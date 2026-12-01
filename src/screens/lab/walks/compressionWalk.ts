/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * COMPRESSION · EXPLORE walkthrough (wave 1, batch B, owner go 2026-11-29).
 * Built to the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_
 * BUILDER_GUIDE.md, Part 2) and its batch-B addendum, on the approved Delay,
 * Reverb and Flanger walks. Pure data (no React):
 * test/walkthroughCompression_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx compConfig, FxLabScreen fxWalkName):
 *   dock, in order — THRESH (THRESHOLD, the teaching slider, on the lane when
 *   the page opens: −50 … −10 dB, whole dB) · RATIO (2:1 GENTLE / 4:1 MEDIUM /
 *   8:1 STRONG / 20:1 ALMOST A WALL) · SPEED (the group key `env`: ATTACK
 *   0.5 ms FAST / 5 ms / 25 ms PUNCH / 100 ms and RELEASE 30 / 120 / 500 ms,
 *   chips `chip:attack` / `chip:release`) · MAKEUP (0 dB / +6 dB) · SOURCE
 *   (CLICK 120 / SINE 440 Hz / PINK NOISE; with CLICK picked the key reads
 *   TEMPO 120 and the lane sets the clicks' tempo); walk names thresh · ratio
 *   · attack · release · makeup · src, the group key env.
 *   Readouts (BezelReadouts cellName): THRESH → bezel:thresh, RATIO →
 *   bezel:ratio, GR → bezel:gr (LIVE: fxGrStatus while the sound plays; "— dB"
 *   stopped; on SINE with the app's sound off, a MODEL value).
 *   Opening values: thresh −40, ratio 4, attack 5, release 120, makeup 0,
 *   source 'click', tempo 120.
 *
 * THE DISPLAY (fxAnim.tsx DynamicsFlow, measured in the preview 2026-11-30 at
 * 375x667: glass [10,126,355,160]; the flow canvas [11,147,313,118], so the
 * scene is 313 units wide; the live GR ladder sits right of it, x 337–357,
 * y 146–268). STAGE_FRAC 0.42 → the green COMP bar at x ≈ 142.
 *   `in`     IN: inX0 = 6 → inX1 = stage − 16 (x 17 → 127) with the dashed
 *            threshold guides and the "5 ms CLICK · 120 BPM" note: x 0 → 0.34.
 *   `out`    OUT: outX0 = stage + 10 → outX1 = w − 6 (x 152 → 318): the
 *            output over the dotted outline (the click untouched) and, on
 *            CLICK, the amber GR strip: x 0.39 → 0.88.
 *   `gr`     the amber GR strip (its 0 dB line at scene y h − 30, 22 pt deep
 *            at 20 dB: screen y 235 → 257) and its GR PEAK label (y 222–237,
 *            x 156–252): x 0.40 → 0.88, y 0.58 → 0.86.
 *   `ladder` the live GR ladder (0 … 30): x 0.92 → 0.99, y 0.10 → 0.90.
 *
 * WHAT THE DISPLAY SHOWS (fxAnim's detector, the engine's own, re-run for
 * this walk on the 48 kHz grid at CLICK 120): at THRESH −40, ATTACK 5,
 * RATIO 4:1, RELEASE 120 the GR PEAK is 5.5 dB and the spike sits 1.2 dB
 * under its outline; RATIO 2:1 / 8:1 / 20:1 → 3.6 / 6.4 / 6.9 dB; ATTACK
 * 25 ms PUNCH → 0.0, 0.5 ms FAST → 13.0 dB with the spike 10.0 dB lower
 * (8:1 10.5, 20:1 10.8, but 2:1 only 7.7); RELEASE 500 ms → GR never back to
 * 0.0 before the next click and the spike 4.5 dB lower; MAKEUP +6 dB → the
 * spike 4.8 dB OVER its outline. GR PEAK prints 5.5 dB only at RELEASE
 * 120 ms and the CLICK at 120 BPM (30 ms: 5.4; 60 BPM 5.4, 180 BPM 5.6,
 * 240 BPM 5.9); the FAST 13.0 holds at every tempo but reads 13.1 at
 * RELEASE 500. Hence the requirements below.
 *
 * GR PEAK OR LIVE GR (coordinator-approved content.ts A–G, 2026-11-30):
 * steps 1–2 read GR PEAK and the strip, which the display draws from the
 * settings, sound on or off — so they need no sound (step 1 still asks for ▶
 * because its DO does; step 2 works stopped, on the web, and with Show me).
 * Steps 3–5 quote the LIVE GR readout on the steady tone (sound off it shows
 * a MODEL value that does not match: 7.5 for "about 7"), so their done rule
 * includes ▶ playing, a `keep` asks for ▶ first while it is stopped, and a
 * requirement keeps a stopped sound from leaving a GR claim on screen. On
 * the web ▶ is `blocked`: the card says so and shows NEXT (WalkthroughHost
 * blockedReason).
 *
 * TOUR (as Delay): the display, the readouts, then ONE card per dock key in
 * dock order — THRESH (its key and its own slider are one control: one card,
 * pulsing the slider), RATIO, SPEED, MAKEUP, SOURCE — and the header ▶.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts compression), word for
 * word; this file adds only their wiring (stepsWith), by position.
 */
import { COMPRESSION_SCREEN_GUIDES } from '../compressionScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a NOTICE gives way to its restore line, and a step asks for it
 * first as "First, …". A restore line can show at any time, so it writes out
 * every short form it uses.
 */
const NEEDS = {
  /** The amber GR strip and GR PEAK are drawn for CLICK only (SINE draws
   *  "TONE · TRY CLICK", PINK NOISE "NOISE · TRY CLICK"). */
  click: { rule: { state: 'source', eq: 'click' }, restore: 'To see each click and its amber strip, tap SOURCE and pick CLICK 120.', tap: ['key:src', 'chip:src'] },
  /** Steps 3–4 quote the steady tone's GR. */
  sine: { rule: { state: 'source', eq: 'sine' }, restore: 'Set SOURCE back to SINE 440 Hz (hertz): tap SOURCE and pick SINE 440 Hz.', tap: ['key:src', 'chip:src'] },
  /** GR is measured only while the sound plays ("— dB" stopped). */
  playing: { rule: { state: 'playing' }, restore: 'GR (GAIN REDUCTION) is measured only while the sound plays: tap the play button at the top.', tap: ['play'] },
  /** "3–5 dB" and "about 1 dB lower" hold at −40 only (−35: 1.7 dB, −45: 9.2 dB). */
  thresh40: { rule: { param: 'thresh', eq: -40 }, restore: 'Set THRESH (THRESHOLD) back to −40 dB (decibels): drag the THRESH slider.', tap: ['lane:thresh'] },
  /** 8:1 and 20:1 kick 6.4 / 6.9 dB (not "3–5"); 2:1 squeezes the FAST spike only 7.7 dB (not "about 10"). */
  ratio4: { rule: { param: 'ratio', eq: 4 }, restore: 'Set RATIO back to 4:1 MEDIUM: tap RATIO and pick 4:1 MEDIUM.', tap: ['key:ratio', 'chip:ratio'] },
  /** RELEASE 500 ms: GR never falls back to 0.0 between clicks, and the spike
   *  drops 4.5 dB; GR PEAK reads 5.5 only at 120 ms (30 ms: 5.4) and FAST's
   *  13.0 reads 13.1 at 500 ms. */
  release120: { rule: { param: 'release', eq: 120 }, restore: 'Set RELEASE back to 120 ms (milliseconds): tap SPEED and, under RELEASE, pick 120 ms.', tap: ['key:env', 'chip:release'] },
  /** GR PEAK 5.5 dB is the CLICK at 120 BPM (60: 5.4, 240: 5.9), and the
   *  words' "CLICK 120" is the chip's label only at that tempo (it reads the
   *  live tempo: "CLICK 150"). With another source picked, the slider holds
   *  the tempo only after the CLICK is picked: the line says so. */
  tempo120: { rule: { param: 'tempo', eq: 120 }, restore: 'Set the CLICK tempo back to 120 BPM (beats per minute): tap SOURCE, pick the CLICK and drag the slider to 120.', tap: ['key:src', 'lane:src'] },
  /** +6 dB lifts the spike 4.8 dB OVER its outline. */
  makeup0: { rule: { param: 'makeup', eq: 0 }, restore: 'Set MAKEUP back to 0 dB (decibels): tap MAKEUP and pick 0 dB.', tap: ['key:makeup', 'chip:makeup'] },
} satisfies Record<string, Requirement>;

/** "First, …" while ▶ is stopped (shown only while unmet; part of the done rule). */
const KEEP_PLAYING = { rule: { state: 'playing' }, hint: 'First, tap the play button at the top: GR is measured only while the sound plays.' } as const;

/** The Tour's display lines assume the CLICK: only it draws the amber strip. */
const CLICK_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'click' },
  restore: 'This source draws no amber strip. Tap SOURCE and pick CLICK 120 to see each click turned down.',
  tap: ['key:src', 'chip:src'],
};

export const COMPRESSION_WALK: Walk | undefined = {
  id: 'compression.explore',
  version: 1,
  title: 'COMPRESSION LAB',
  intro: COMPRESSION_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a compressor turns down only the loud parts, and how fast it grabs and lets go.',
    next: 'You’ll set the squeeze yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    GR: 'GAIN REDUCTION',
    THRESH: 'THRESHOLD',
    dB: 'decibels',
    dBFS: 'decibels relative to full scale',
    ms: 'milliseconds',
    Hz: 'hertz',
    BPM: 'beats per minute',
  },
  tour: tourWith({
    display: {
      line: 'The display: the click enters at IN, passes the green COMP stage and leaves at OUT. There the dotted outline is the click untouched; the amber strip below is its GR (GAIN REDUCTION).',
      introduces: ['display'],
      requires: [CLICK_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show THRESH (THRESHOLD), RATIO and GR: where the compressor starts, how hard it works, and how far it turns the sound down (live while the sound plays). Long-press one for its lesson.',
      introduces: ['bezel:thresh', 'bezel:ratio', 'bezel:gr'],
      // About the readouts, true whatever the settings: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for THRESH (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'thresh',
      anchor: ['lane:thresh', 'key:thresh', 'bezel:thresh', 'glass:gr'],
      title: 'THRESH',
      line: 'THRESH sets the level where the compressor starts working. Drag the slider (or tap − / +) from −50 to −10 dB (decibels): the lower it sits, the deeper the amber strip under OUT hangs.',
      introduces: ['lane:thresh', 'key:thresh'],
      tapTargets: ['lane:thresh'],
      requires: [CLICK_ON_GLASS],
    },
    controlCard(
      'ratio',
      'key:ratio',
      'RATIO',
      'Tap RATIO. A row of settings opens: pick 2:1 GENTLE, 4:1 MEDIUM, 8:1 STRONG or 20:1 ALMOST A WALL. The higher the ratio, the harder a click over THRESH is turned down, so the strip hangs deeper.',
      ['bezel:ratio', 'glass:gr'],
      ['key:ratio'],
      [CLICK_ON_GLASS],
    ),
    controlCard(
      'env',
      'key:env',
      'SPEED',
      'Tap SPEED. Two rows of settings open: pick ATTACK 0.5 ms FAST, 5 ms, 25 ms PUNCH or 100 ms (milliseconds), and RELEASE 30 ms, 120 ms or 500 ms: how fast the strip under OUT dips and recovers.',
      ['glass:gr'],
      ['key:env'],
      [CLICK_ON_GLASS],
    ),
    controlCard(
      'makeup',
      'key:makeup',
      'MAKEUP',
      'Tap MAKEUP. A row of settings opens: pick 0 dB or +6 dB. MAKEUP raises everything that leaves the compressor: at +6 dB the sound on the OUT side stands taller, while GR stays the same.',
      ['glass:out'],
      ['key:makeup'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick CLICK 120, SINE 440 Hz (hertz) or PINK NOISE. Each enters at IN peaking near −20 dBFS (decibels relative to full scale).',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the source through the compressor; tap it again to stop it. GR is measured only while it plays. The display moves either way, sound on or off.', ['bezel:gr', 'glass:in', 'glass:out'], ['play'], []),
  ]),
  steps: stepsWith('compression', [
    // 1 · "Tap SOURCE and pick CLICK 120 from its row of settings. Then tap ▶
    // at the top to play it." THRESH −40 and ATTACK 5 (the opening values the
    // tour may have moved) are keeps: "First, …" only while one is off, and
    // part of the done rule. The CLICK's tempo, RATIO, RELEASE and MAKEUP are
    // what the NOTICE's numbers need (preconditions). ATTACK is a keep, never a
    // requirement: step 2 changes it while this NOTICE is still on its card.
    // The NOTICE reads GR PEAK and the strip (drawn, sound on or off) and
    // says "With sound on" for the live GR: no ▶ requirement, so after NEXT on
    // the web it still shows.
    {
      id: 'compression.play',
      doneLine: 'You picked CLICK 120 and pressed play.',
      done: { all: [{ state: 'source', eq: 'click' }, { param: 'thresh', eq: -40 }, { param: 'attack', eq: 5 }, { state: 'playing' }] },
      keep: [
        { rule: { param: 'thresh', eq: -40 }, hint: 'First, THRESH needs to read −40 dB: drag the THRESH slider to −40 dB.' },
        { rule: { param: 'attack', eq: 5 }, hint: 'First, ATTACK needs to read 5 ms: tap SPEED and, under ATTACK, pick 5 ms.' },
      ],
      requires: [NEEDS.click, NEEDS.thresh40, NEEDS.tempo120, NEEDS.ratio4, NEEDS.release120, NEEDS.makeup0],
      tapTargets: ['lane:thresh', 'key:env', 'chip:attack', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in'],
      noticeAnchor: ['glass:gr', 'glass:out', 'bezel:gr'],
    },
    // 2 · "Tap SPEED and, under ATTACK, pick 25 ms PUNCH, then 0.5 ms FAST."
    // Its NOTICE reads GR PEAK (0.0 dB, then 13.0 dB) and the drawn spike: no
    // sound needed, so it completes stopped and on the web, and Show me can do
    // it. THRESH −40 is a keep (in the done rule, a param Show me can set). The
    // CLICK is a requirement, not a keep: a source in the done rule could not
    // be shown (ruleShowable takes params only). Step 3 picks SINE while this
    // NOTICE is still on its card: the engine's hand-off (noticeRequires) stops
    // judging the CLICK there.
    {
      id: 'compression.attack',
      doneLine: 'You took ATTACK from 25 ms PUNCH to 0.5 ms FAST.',
      done: { all: [{ param: 'thresh', eq: -40 }, { seq: [{ param: 'attack', eq: 25 }, { param: 'attack', eq: 0.5 }] }] },
      keep: [{ rule: { param: 'thresh', eq: -40 }, hint: 'First, THRESH needs to read −40 dB: drag the THRESH slider to −40 dB.' }],
      requires: [NEEDS.click, NEEDS.tempo120, NEEDS.ratio4, NEEDS.release120, NEEDS.makeup0],
      tapTargets: ['lane:thresh', 'key:env', 'chip:attack'],
      anchor: ['key:env', 'glass:gr', 'glass:out'],
      noticeAnchor: ['glass:gr', 'glass:out'],
    },
    // 3 · "Tap SPEED and, under ATTACK, pick 5 ms. Then set SOURCE to SINE
    // 440 Hz, RATIO to 4:1 MEDIUM and THRESH to −30 dB. Then drag THRESH up to
    // −20 dB." Live GR on the tone: ▶ first. THRESH moves in whole
    // dB: tol 0.5 accepts exactly −30, then −20 (the NOTICE's numbers: −29
    // reads 6.8, −31 8.3; at −20 the tone no longer crosses).
    {
      id: 'compression.threshold',
      doneLine: 'You rode THRESH from −30 dB up to −20 dB.',
      done: {
        all: [
          { param: 'attack', eq: 5 },
          { state: 'source', eq: 'sine' },
          { param: 'ratio', eq: 4 },
          { state: 'playing' },
          { seq: [{ param: 'thresh', near: -30, tol: 0.5 }, { param: 'thresh', near: -20, tol: 0.5 }] },
        ],
      },
      keep: [KEEP_PLAYING],
      requires: [NEEDS.playing, NEEDS.sine],
      tapTargets: ['play', 'key:env', 'chip:attack', 'key:src', 'chip:src', 'key:ratio', 'chip:ratio', 'lane:thresh'],
      anchor: ['lane:thresh', 'bezel:thresh', 'bezel:gr', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:ladder'],
    },
    // 4 · "Drag THRESH back down to −30 dB. Then tap RATIO and pick 2:1
    // GENTLE, 4:1 MEDIUM, 8:1 STRONG and 20:1 ALMOST A WALL, in that order."
    // The DO asks for −30 itself (step 3 leaves THRESH at −20), so no THRESH
    // keep. At −31 the tone goes 11 dB over, so "never past 10 dB" needs
    // exactly −30. Live GR: ▶ first.
    {
      id: 'compression.ratio',
      doneLine: 'You stepped RATIO from 2:1 GENTLE to 20:1 ALMOST A WALL.',
      done: {
        all: [
          { param: 'thresh', near: -30, tol: 0.5 },
          { state: 'playing' },
          { seq: [{ param: 'ratio', eq: 2 }, { param: 'ratio', eq: 4 }, { param: 'ratio', eq: 8 }, { param: 'ratio', eq: 20 }] },
        ],
      },
      keep: [KEEP_PLAYING],
      requires: [NEEDS.playing, NEEDS.sine],
      tapTargets: ['play', 'lane:thresh', 'key:ratio', 'chip:ratio'],
      anchor: ['lane:thresh', 'bezel:thresh', 'key:ratio', 'bezel:ratio', 'bezel:gr', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:ladder'],
    },
    // 5 · "Tap MAKEUP and pick +6 dB from its row of settings." OUT grows on
    // any source; "GR stays the same" is the live readout: ▶ first.
    {
      id: 'compression.makeup',
      doneLine: 'You set MAKEUP to +6 dB.',
      done: { all: [{ param: 'makeup', eq: 6 }, { state: 'playing' }] },
      keep: [KEEP_PLAYING],
      requires: [NEEDS.playing],
      tapTargets: ['play', 'key:makeup', 'chip:makeup'],
      anchor: ['key:makeup', 'bezel:gr', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:gr'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    in: { x: 0, y: 0.12, w: 0.34, h: 0.76 },
    out: { x: 0.39, y: 0.12, w: 0.49, h: 0.76 },
    gr: { x: 0.4, y: 0.58, w: 0.48, h: 0.28 },
    ladder: { x: 0.92, y: 0.1, w: 0.07, h: 0.8 },
  },
  // ATTACK and RELEASE live in the SPEED tray; ▶, the source and its tempo have keys of their own.
  paramControls: { attack: 'env', release: 'env', source: 'src', playing: 'play', tempo: 'src' },
  labels: { thresh: 'THRESH', ratio: 'RATIO', env: 'SPEED', attack: 'ATTACK', release: 'RELEASE', makeup: 'MAKEUP', src: 'SOURCE' },
  introduces: ['display', 'bezel:thresh', 'bezel:ratio', 'bezel:gr', 'lane:thresh', 'key:thresh', 'key:ratio', 'key:env', 'key:makeup', 'key:src', 'play'],
};
