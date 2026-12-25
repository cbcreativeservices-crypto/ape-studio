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
 *   the page opens: −50 … −10 dB, whole dB) · RATIO (a slider since owner
 *   2026-12-02, 1:1 … 20:1, the old chips
 *   8:1 STRONG / 20:1 ALMOST A WALL) · SPEED (the group key `env`: ATTACK
 *   0.5 ms FAST / 5 ms / 50 ms PUNCH / 100 ms and RELEASE 30 / 120 / 500 ms,
 *   chips `chip:attack` / `chip:release`) · MAKEUP (0 dB / +6 dB) · SOURCE
 *   (BURST 1 kHz / CLICK 120 / SINE 440 Hz / PINK NOISE; with CLICK picked
 *   the key reads TEMPO 120 and the lane sets the clicks' tempo); walk names thresh · ratio
 *   · attack · release · makeup · src, the group key env.
 *   Readouts (BezelReadouts cellName): THRESH → bezel:thresh, RATIO →
 *   bezel:ratio, GR → bezel:gr (LIVE: fxGrStatus while the sound plays; "— dB"
 *   stopped; on SINE with the app's sound off, a MODEL value).
 *   Opening values (owner 2026-12-05: "raise the threshold and lower the default ratio to 2:1", then
 *   "increase ratio now to 4:1"; then, "it sounds no different in volume before and after compression",
 *   back to THRESH −40): thresh −40, ratio 4, attack 0.5, release 30, makeup 0 (no MAKEUP: "it will not
 *   convey visually the compressed signal getting smaller"). At −40 / 4:1: GR PEAK 15.0 / 14.8 / 10.2 /
 *   9.0 dB at ATTACK 0.5 / 5 / 25 / 100; OUT's loudest moment −34.9 / −30.2 / −23.6 / −21.0 dBFS; the
 *   held part 9.0 dB (RELEASE 120: 9.1, 500: 11.4). (At −30: 7.5 and 1.5, too little to hear.)
 *   The table below is at the old opening, −40 / 4:1.
 *   source 'burst' (the SOUND EVENT; owner 2026-12-02, "Yes, use BURST"), tempo 120.
 *
 * THE NUMBERS TABLE (2026-12-03, the ADSR note; every number the words quote
 * comes from here, and the tests re-run them). THE SOUND EVENT is one 1 kHz
 * note with a real ADSR shape (owner 2026-12-03: "the waveform traveling by
 * should have a real ADSR shape to it and not a square on/sustain/off block";
 * picked "Real ADSR, true GR"), built like a struck note, a transient and a
 * body (owner, the same day: "attack time BEGINS then, once the threshold is
 * passed"; "that way the 25 ms PUNCH setting shows the transient pass above
 * and then compress the signal after it"): the LOUD START jumps to its peak
 * (−20 dBFS) in 10 ms, stays 15 ms and drops 8 dB in 15 ms; the HELD PART
 * (−28 dBFS) lasts to 500 ms; the FADE takes 300 ms; 0.8 s in all, one every
 * 3 s (compBurstGr.ts). The loud start is that short so that it does not
 * charge the GR up before the held part (owner: "im not seeing 100 ms (4x
 * longer) look any different than 25 ms attack"). The lab's model: nothing until the level goes over
 * THRESH (a hard knee); from there the GR is smoothed in dB, ATTACK while it
 * deepens, RELEASE while it climbs back. FULL GR is what THRESH and RATIO call
 * for at the loudest moment.
 *   ATTACK 0.5 / 5 / 25 / 100 ms at THRESH −40, 4:1, RELEASE 30:
 *     GR PEAK 15.0 / 14.8 / 10.2 / 9.0 dB (FULL GR is 15.0);
 *     OUT's loudest moment −34.9 / −30.2 / −23.6 / −21.0 dBFS (FAST flattens
 *     the loud start; PUNCH lets it through, 11 dB louder);
 *     GR on the held part 9.0 dB at every ATTACK (it goes 12 dB over THRESH);
 *     WHEN THE HELD PART BEGINS (40 ms in) the GR is at 13.7 / 13.6 / 10.1 /
 *     4.2 dB, and it is within 10% of 9.0 dB after about 90 / 90 / 50 / 210 ms:
 *     at 100 ms the held part comes out loud and sinks, a slope four times as
 *     long as at 25 ms.
 *   RATIO 1:1 / 2:1 / 4:1 / 8:1 / 20:1 (ATTACK 0.5): GR PEAK 0 / 10.0 / 15.0 /
 *     17.5 / 19.0 dB; on the held part 0 / 6.0 / 9.0 / 10.5 / 11.4 dB; at 20:1
 *     the loud start comes out at −38.9 dBFS and the held part at −39.4, both
 *     near THRESH (−40).
 *   THRESH −50 / −45 / −40 / −30 / −25 / −20 (4:1): GR PEAK 22.5 / 18.8 / 15.0 /
 *     7.5 / 3.8 / 0; on the held part 16.5 / 12.8 / 9.0 / 1.5 / 0 / 0 (at
 *     −25 dB only the loud start goes over). The deepest the controls can ask for (−50, 20:1) is
 *     28.5 dB: the GR graph and the GR meter beside it both read 0 to −30 dB.
 *   RELEASE 30 / 120 / 500 ms (ATTACK 0.5): GR on the held part, just before
 *     the fade, 9.0 / 9.1 / 11.4 dB (a slow RELEASE keeps it turned down more
 *     than its own level calls for); GR back under 0.5 dB about 0.7 / 0.9 /
 *     2.1 s after the note starts; OUT's fixed span is 2.2 s.
 *   MAKEUP: OUT louder by exactly MAKEUP; GR unchanged.
 *   The phone's engine today (Effects.hpp smooths the LEVEL, not the GR) reads
 *     a little differently at slow ATTACK: the native change is on the build
 *     queue (must-do E5).
 * The notes below about the 300 ms tone, the 50 ms burst and the CLICK are
 * HISTORY.
 *
 * THE DISPLAY (fxAnim.tsx CompFlow; pre-review 2026-12-01 on rules 36–42 and
 * the approved EQ pattern; owner review 2026-12-01: "as ratio and speed are
 * being adjusted below i see no change to the display above"). The house look
 * on top, ZOOMED IN ON ONE CLICK (each half shows the same 5.6 ms, a faint
 * division every 1 ms, "ZOOMED · 1 ms / DIV"): a gray source goes IN, through
 * the green COMP stage, and comes OUT amber, on one center line, every 48 kHz
 * sample through the engine's detector. The top row names its lines: the
 * dashed THRESH line (with the slider's number) and the dotted NO COMPRESSION
 * line (the click's untouched outline). Under it, its own labeled strip: GR
 * (GAIN REDUCTION), 0 to 15 dB with 5 dB lines, scrolling at the click's
 * tempo with NOW at the right (100 ms / DIV), with its readout (GR PEAK on
 * the CLICK and the NOISE, GR on the SINE) marked MODEL, NOT MEASURED: worked
 * out from the settings, so it teaches on the web and with the sound off.
 * Every SOURCE draws it. The drawing REGISTERS its spots by name (rule 41):
 *   'comp.wave'   the whole IN to OUT wave box;
 *   'comp.in'     the wave left of the green COMP stage (and the THRESH line);
 *   'comp.out'    the wave right of it;
 *   'comp.gr'     the whole GR strip;
 *   'comp.ladder' the live GR ladder right of the display (FxLabScreen FxStage).
 *
 * THE BURST (owner 2026-12-02: "in SPEED: only 0.5 ms FAST shows on the
 * display"; picked "Yes, use BURST"). The 5 ms CLICK is over before any
 * ATTACK slower than 0.5 ms can act, so the walk now reads the engine's 50 ms
 * TONE BURST (fxAnim compBurstGrProfile, the engine's detector on its 48 kHz
 * grid; test/screenGuide_compression_20261031 re-runs it): at THRESH −40,
 * 4:1 and RELEASE 30 (the opening value since owner 2026-12-02: "Start RELEASE
 * at 30 ms + burst shading") the GR PEAK at ATTACK 0.5 / 5 /
 * 25 / 100 ms → 14.6 / 12.7 / 8.1 / 1.5 (ONE burst every 3 s since owner
 * 2026-12-02, paced by the screen, the engine's 10 ms fade-in on its start),
 * back at 0 dB about 100 ms in; at 25 ms PUNCH GR starts 16 ms in, so the
 * burst's start passes whole. On the display each burst travels through,
 * slowed (owner 2026-12-02, "The burst travels through").
 * RATIO 2:1 / 8:1 / 20:1 → 8.4 / 14.8 / 16.0; RELEASE 120 / 500 → 12.9 /
 * 13.0; MAKEUP leaves GR alone. On the SINE at −30 dB (5/30 ms) GR is 4.2 /
 * 6.4 / 7.4 / 8.1 dB for 2:1 … 20:1. The CLICK notes below are history.
 *
 * WHAT THE CLICK SHOWED (fxAnim's detector, the engine's own, re-run for
 * this walk on the 48 kHz grid at CLICK 120): at THRESH −40, ATTACK 5,
 * RATIO 4:1, RELEASE 120 the GR PEAK is 5.5 dB; the zoomed click's first
 * 2 ms pass whole, its end is turned down 4–5.5 dB, and its loudest moment
 * sits 1.2 dB under its outline; RATIO 2:1 / 8:1 / 20:1 → 3.6 / 6.4 / 6.9 dB;
 * ATTACK 50 ms PUNCH → 0.0 (the click passes untouched), 0.5 ms FAST →
 * 13.0 dB with only the click's first millisecond whole and the rest about
 * 10 dB lower (8:1 10.5, 20:1 10.8, but 2:1 only 7.7); RELEASE 500 ms → GR
 * never back to 0.0 before the next click, so the click is turned down
 * sooner (3.4 dB at 2 ms), 4.5 dB lower at its peak; MAKEUP +6 dB → the click drawn
 * 4.8 dB OVER its outline. GR PEAK prints 5.5 dB only at RELEASE
 * 120 ms and the CLICK at 120 BPM (30 ms: 5.4; 60 BPM 5.4, 180 BPM 5.6,
 * 240 BPM 5.9); the FAST 13.0 holds at every tempo but reads 13.1 at
 * RELEASE 500. Hence the requirements below.
 *
 * GR PEAK OR LIVE GR (coordinator-approved content.ts A–G, 2026-11-30):
 * steps 1–2 read GR PEAK and the GR graph, which the display draws from the
 * settings, sound on or off — so they need no sound (step 1 still asks for ▶
 * because its DO does; step 2 works stopped, on the web, and with Show me).
 * Steps 3–5 quote the LIVE GR readout on the steady tone, so their done rule
 * includes ▶ playing, a `keep` asks for ▶ first while it is stopped, and a
 * requirement keeps a stopped sound from leaving a GR claim on screen. On
 * the web ▶ is `blocked`: the card says so and shows NEXT (WalkthroughHost
 * blockedReason); the GR graph then still shows the same number as a MODEL
 * (the engine's detector on the real sine, compSineGr.ts: 4.7 / 7.0 / 8.2 /
 * 8.9 dB at −30 dB for 2:1 … 20:1, the NOTICEs' "about 5, 7, 8, then 9").
 *
 * TOUR (as EQ): the display (the wave box only, the GR graph HIDDEN), the GR
 * graph, the readouts, then ONE card per dock key in dock order — THRESH (its
 * key and its own slider are one control: one card, pulsing the slider; on the
 * lane when the page opens), RATIO, SPEED, MAKEUP, SOURCE — and the header ▶.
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
  /** Steps 1–2 read the BURST and its GR PEAK (the CLICK is too short for a
   *  slow ATTACK, SINE draws one steady GR, PINK NOISE a wandering one). */
  burst: { rule: { state: 'source', eq: 'burst' }, restore: 'To see each sound event and how far it is turned down, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).', tap: ['key:src', 'chip:src'] },
  /** Steps 3–4 quote the steady tone's GR. */
  sine: { rule: { state: 'source', eq: 'sine' }, restore: 'Tap SOURCE and pick SINE 440 Hz (hertz), the steady tone.', tap: ['key:src', 'chip:src'] },
  /** Owner 2026-12-05 (back to −40 after "it sounds no different in volume before and after compression":
   *  at −30 the held part was only 2 dB over and dropped 1.5 dB): GR PEAK 15.0 and "about 9 dB on the held
   *  part" hold at THRESH −40 only (−35: 11.3 and 5.3, −30: 7.5 and 1.5). */
  thresh40: { rule: { param: 'thresh', eq: -40 }, restore: 'Drag the THRESH (THRESHOLD) slider back to −40 dB (decibels), the level this step uses.', tap: ['lane:thresh'] },
  /** …and at 4:1 only (2:1: 10.0 and 6.0, 8:1: 17.5 and 10.5). */
  ratio4: { rule: { param: 'ratio', near: 4, tol: 0.25 }, restore: 'Drag the RATIO slider back to 4:1, the setting this step uses.', tap: ['lane:ratio'] },
  /** "About 9 dB on the held part" holds at RELEASE 30 ms only (120 ms: 9.1,
   *  500 ms: 11.4). The SINE steps quote the opening RELEASE 30 (as they
   *  always quoted the opening value). */
  release30: { rule: { param: 'release', eq: 30 }, restore: 'Tap SPEED and, under RELEASE, pick 30 ms (milliseconds), the setting this step uses.', tap: ['key:env', 'chip:release'] },
  /** +6 dB draws the burst bigger on OUT ("drawn smaller than on IN" holds at 0 dB). */
  makeup0: { rule: { param: 'makeup', near: 0, tol: 0.25 }, restore: 'Drag the MAKEUP slider back to 0 dB (decibels), the setting this step uses.', tap: ['lane:makeup'] },
} satisfies Record<string, Requirement>;

/**
 * STEPS 4 TO 6 DO NOT NEED THE PLAY BUTTON (owner 2026-12-04: "I did all steps in STEP 4 and there was no
 * confirmation or a green text (success...) type message - same for step 5, 6"). They used to count only while
 * the sound played, because GR was measured only then. Since 2026-12-03 the GR readout shows the MODEL value
 * while the sound is stopped (6.4 dB, then 0.0; 4.2 / 6.4 / 7.4 / 8.1; unchanged by MAKEUP: the numbers their
 * NOTICEs quote), so each step completes on its settings alone: with the sound off, and on the web.
 */

/** The Tour's display lines describe the BURST, and the GR graph dipping on
 *  each one (SINE draws one steady GR, PINK NOISE a wandering one). */
const BURST_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'burst' },
  restore: 'These words are about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz) to see each sound event turned down.',
  tap: ['key:src', 'chip:src'],
};

/** The Tour cards that say how OUT is drawn ("lower in volume, shown smaller on OUT"; "at 20:1 the loud
 *  parts … shown near its line") hold at MAKEUP 0 dB only: +6 dB left from an earlier run draws the loud
 *  start on OUT at its ORIGINAL PEAK (owner 2026-12-08, finding 5). The tour had put THRESH and RATIO back,
 *  never MAKEUP. A restore line under the card, never a change to the owner's locked words. */
const MAKEUP_AT_0: Requirement = {
  rule: { param: 'makeup', near: 0, tol: 0.25 },
  restore: 'These words are about MAKEUP at 0 dB (decibels), adding nothing. Tap MAKEUP and drag its slider back to 0 dB.',
  tap: ['key:makeup', 'lane:makeup'],
};

export const COMPRESSION_WALK: Walk | undefined = {
  id: 'compression.explore',
  version: 1,
  title: 'COMPRESSION LAB',
  intro: COMPRESSION_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a compressor turns only the loud parts down, and how fast it grabs and lets go.',
    next: 'You’ll set the compressor yourself and see each change as it happens.',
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
    kHz: 'kilohertz',
  },
  tour: [
    ...tourWith({
      display: {
        // OWNER'S WORDING, LOCKED (test/walkthroughCompression_20261129, exact match). He corrected this card on 2026-12-03
        // ("so it comes out lower in volume, shown smaller in the display"). The same afternoon it was rewritten
        // to describe the note's shape and his words were dropped; he caught it ("I fixed this text before - it
        // read correct"). Do not reword it. A new fact goes on another card, or is put to the owner first.
        line: 'On the display, each sound event goes IN, through COMP, and OUT. Over the dashed THRESH (THRESHOLD) line it is turned down: lower in volume, shown smaller on OUT.',
        introduces: ['display'],
        requires: [BURST_ON_GLASS, MAKEUP_AT_0],
      },
    })
      .slice(0, 1)
      // Rule 40 (as EQ): only the wave box is lit; the GR graph is covered
      // until its own card (next) explains it.
      .map((c) => ({ ...c, anchor: 'comp.wave' as const, hide: ['comp.gr' as const] })),
    // The note's three parts get a card of their own (owner 2026-12-03 evening: the first card is his
    // wording and stays as it is; a new fact goes on another card). Lit on IN, where the note is still
    // as it was made: nouns, not "drops" or "fades", which read as the compressor acting on it.
    {
      id: 'event',
      anchor: 'comp.in',
      hide: ['comp.gr'],
      title: 'THE SOUND EVENT',
      line: 'Each sound event is one note. On IN, before the compressor, it has three parts: a short loud start first, then a quieter held part, shown smaller, then a fade at the end.',
      requires: [BURST_ON_GLASS],
    },
    // The dotted ORIGINAL PEAK line gets its own card before the GR graph (owner
    // 2026-12-03: "Things need to make as much sense the first time they are
    // seen or introduced"; "help to teach and make connections"): it was on
    // screen from the first card but no card explained it. The gap it shows on
    // OUT is the very thing the GR graph (next card) measures.
    {
      id: 'peak',
      anchor: 'comp.wave',
      hide: ['comp.gr'],
      title: 'ORIGINAL PEAK',
      line: 'The dotted ORIGINAL PEAK line shows how high the loud start reached on IN. On OUT the loud start is lower in volume, shown smaller. The gap between the two is how much quieter the loud start is heard.',
      requires: [BURST_ON_GLASS, MAKEUP_AT_0],
    },
    {
      id: 'gr',
      // The GR meter beside the display is lit with the graph (owner 2026-12-03:
      // "this should also be showing the vertical GR meter on the far right").
      anchor: ['comp.gr', 'comp.ladder'],
      title: 'THE GR GRAPH',
      // OWNER'S WORDING, LOCKED (test/ownerWording_compression_20261203). He set the reference point first
      // ("explain 0dB so then the Deeper means more makes sense") and the words "the more the sound is turned
      // down" on 2026-12-03. The HARD KNEE has a card of its own after RATIO, not squeezed into this one.
      line: 'The GR (GAIN REDUCTION) graph and the GR meter start at 0 dB (decibels): nothing turned down. The deeper they dip, the more the sound is turned down. GR PEAK is the deepest dip.',
      requires: [BURST_ON_GLASS],
    },
    ...tourWith({
      readouts: {
        // The owner's reviewed sentence (2026-12-03 morning). MODEL is explained on the PLAY card, in a whole
        // sentence; squeezing it in here had turned this card into fragments ("how hard it works").
        line: 'The readouts show THRESH (THRESHOLD), RATIO and GR: the level where the compressor starts, how hard it turns the sound down, and how much it is turning it down now. Long-press one for its lesson.',
        introduces: ['bezel:thresh', 'bezel:ratio', 'bezel:gr'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for THRESH (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'thresh',
      // The whole wave box is lit (was the IN half only): THRESH's line runs across IN and OUT, and what it
      // changes is seen on OUT. The owner's reviewed wording.
      anchor: ['lane:thresh', 'key:thresh', 'bezel:thresh', 'comp.wave', 'comp.gr'],
      title: 'THRESH',
      line: 'THRESH is the level where the compressor starts turning loud parts down. Drag the slider from −50 to −10 dB. The lower the dashed line, the more is turned down: the GR graph dips deeper.',
      introduces: ['lane:thresh', 'key:thresh'],
      tapTargets: ['lane:thresh'],
      requires: [BURST_ON_GLASS],
      // Rule 57 (owner 2026-12-03): RATIO shows nothing with THRESH high.
      nextRequires: [{ rule: { param: 'thresh', max: -40 }, restore: 'Before NEXT, drag THRESH back down to −40 dB or lower, so the sound event goes over it and RATIO has something to turn down.', tap: ['lane:thresh'] }],
    },
    // RATIO and MAKEUP are sliders (owner 2026-12-02): like THRESH, the card
    // puts its slider on the lane (rule 42) and lights the parts it moves.
    {
      id: 'ratio',
      anchor: ['lane:ratio', 'key:ratio', 'bezel:ratio', 'comp.out', 'comp.gr'],
      title: 'RATIO',
      line: 'RATIO sets how hard the compressor turns down what goes over THRESH. 1:1 turns nothing down. Drag the RATIO slider from 1:1 to 20:1. At 20:1, loud parts come out just over THRESH, shown near its line.',
      introduces: ['lane:ratio', 'key:ratio'],
      tapTargets: ['lane:ratio'],
      requires: [BURST_ON_GLASS, MAKEUP_AT_0],
      // Rule 57: at 1:1 nothing is turned down, so SPEED would show nothing.
      nextRequires: [{ rule: { param: 'ratio', min: 4 }, restore: 'Before NEXT, drag RATIO back up to 4:1 or higher, so the sound is turned down and the SPEED settings can be seen on the GR graph.', tap: ['lane:ratio'] }],
    },
    // The knee (the HARD KNEE label, owner 2026-12-03: "Yes, add it"). A knee is about LEVEL, not time: the
    // full RATIO applies as soon as the level is over THRESH. A first draft called it a "sharp start", which
    // on a time graph reads as ATTACK (both independent readers caught it). So it comes after RATIO, which
    // it needs. It is said as what the compressor AIMS for (2026-12-04): "a sound just over it already gets
    // the full RATIO" and "just under THRESH is not turned down at all" were promises about every moment,
    // and the ATTACK and RELEASE steps show both broken (the first moments over THRESH get through at 25 ms;
    // the fade under THRESH is still turned down 10 dB at RELEASE 500). Both independent readers caught it.
    {
      id: 'knee',
      anchor: ['comp.gr', 'comp.wave'],
      // The RATIO slider and key are covered on this card (owner 2026-12-05: "Har knee guide step should hide
      // ratio - it is confusing that it is still available"): the RATIO card left its slider in the lane.
      hide: ['lane:ratio', 'key:ratio'],
      title: 'HARD KNEE',
      line: 'HARD KNEE means there is no in-between. Just under THRESH, the compressor aims to turn nothing down. Just over THRESH, it aims for the full RATIO.',
      requires: [BURST_ON_GLASS],
    },
    // NO FULL GR CARD (owner 2026-12-04: "this is not usual on compressors and should not get an explanation
    // like it matters ... it is only explaining the screen"; RATIO moved "the threshold line" in the GR graph).
    // The FULL GR line and its label are gone from the drawing (his pick: "Remove the line"), so there is
    // nothing here to explain: the GR graph is the 0 dB line, the scale and the dip, as on a real compressor.
    controlCard(
      'env',
      'key:env',
      'SPEED',
      'Tap SPEED. Two rows of settings open. Pick ATTACK 0.5 ms FAST, 5 ms, 50 ms PUNCH or 100 ms (milliseconds). Pick RELEASE 30, 120 or 500 ms. They set how fast the volume drops and returns (GR graph).',
      ['comp.gr', 'comp.out'],
      ['key:env'],
      [BURST_ON_GLASS],
    ),
    {
      id: 'makeup',
      anchor: ['lane:makeup', 'key:makeup', 'comp.out', 'comp.gr'],
      title: 'MAKEUP',
      line: 'MAKEUP turns the sound up after the compressor. At 0 dB (decibels) it adds nothing. Drag the MAKEUP slider to +12 dB. The sound event comes out louder, shown bigger, but the GR graph stays the same.',
      introduces: ['lane:makeup', 'key:makeup'],
      tapTargets: ['lane:makeup'],
      requires: [],
    },
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick SOUND EVENT 1 kHz (kilohertz), CLICK 120, SINE 440 Hz (hertz) or PINK NOISE. At IN, each peaks near −20 dBFS (decibels relative to full scale).',
      ['comp.in', 'comp.gr'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the compressor; tap it again to stop. While it plays, the GR readout and GR meter are measured. When it stops, they show MODEL: worked out from the settings.',
      ['bezel:gr', 'comp.ladder', 'comp.in', 'comp.out'],
      ['play'],
      [],
    ),
  ],
  steps: stepsWith('compression', [
    // 1 · "Tap the play button at the top to play the sound event." (Owner
    // 2026-12-05, "fix the Compression step 1 too", as Gate and Limiter: it
    // began "Tap SOURCE and pick SOUND EVENT 1 kHz", which changed nothing on
    // a fresh lab, where it is already picked. A SOURCE left elsewhere is
    // asked for first by NEEDS.burst.) THRESH −40 and ATTACK 5 (the opening values the
    // tour may have moved) are keeps: "First, …" only while one is off, and
    // part of the done rule. RATIO, RELEASE and MAKEUP are
    // what the NOTICE's numbers need (preconditions). ATTACK is a keep, never a
    // requirement: step 2 changes it while this NOTICE is still on its card.
    // The NOTICE reads GR PEAK and the strip (drawn, sound on or off) and
    // says "With sound on" for the live GR: no ▶ requirement, so after NEXT on
    // the web it still shows.
    {
      id: 'compression.play',
      doneLine: 'You played the sound event.',
      // The SOURCE is not in the done rule: there it would never be asked for
      // first (requires.ts), and NEEDS.burst is part of the step's rule anyway.
      done: { all: [{ param: 'thresh', eq: -40 }, { param: 'attack', eq: 0.5 }, { state: 'playing' }] },
      keep: [
        { rule: { param: 'thresh', eq: -40 }, hint: 'First, drag the THRESH slider to −40 dB.' },
        { rule: { param: 'attack', eq: 0.5 }, hint: 'First, tap SPEED and, under ATTACK, pick 0.5 ms FAST.' },
      ],
      requires: [NEEDS.burst, NEEDS.thresh40, NEEDS.ratio4, NEEDS.release30, NEEDS.makeup0],
      tapTargets: ['lane:thresh', 'key:env', 'chip:attack', 'play'],
      anchor: ['play', 'comp.in'],
      noticeAnchor: ['comp.gr', 'comp.out', 'bezel:gr'],
    },
    // 2 · "Tap SPEED and, under ATTACK, pick 50 ms PUNCH, then 0.5 ms FAST." (PUNCH was 25 ms until owner 2026-12-05: "25ms is not letting tranisetn pass")
    // Its NOTICE reads the drawn note (the loud start through at PUNCH, flattened at FAST): no
    // sound needed, so it completes stopped and on the web, and Show me can do
    // it. THRESH −40 is a keep (in the done rule, a param Show me can set). The
    // BURST is a requirement, not a keep: a source in the done rule could not
    // be shown (ruleShowable takes params only). Step 3 picks SINE while this
    // NOTICE is still on its card: the engine's hand-off (noticeRequires) stops
    // judging the BURST there.
    {
      id: 'compression.attack',
      doneLine: 'You picked ATTACK 50 ms PUNCH, then 0.5 ms FAST.',
      done: { all: [{ param: 'thresh', eq: -40 }, { seq: [{ param: 'attack', eq: 50 }, { param: 'attack', eq: 0.5 }] }] },
      keep: [{ rule: { param: 'thresh', eq: -40 }, hint: 'First, drag the THRESH slider to −40 dB.' }],
      // No RELEASE requirement (2026-12-03 evening): this NOTICE holds at every RELEASE (it no longer quotes
      // "about 9 dB"), and the RELEASE step, next, changes RELEASE while this NOTICE is still on its card.
      requires: [NEEDS.burst, NEEDS.ratio4, NEEDS.makeup0],
      tapTargets: ['lane:thresh', 'key:env', 'chip:attack'],
      anchor: ['key:env', 'comp.gr', 'comp.out'],
      noticeAnchor: ['comp.gr', 'comp.out'],
    },
    // 3 · RELEASE (owner 2026-12-03 evening: "Yes, add it"): "Tap SPEED and, under RELEASE, pick 500 ms.
    // Watch one sound event go through. Then pick 30 ms." The guide had a step for every control but RELEASE, though its opening card promises "how
    // fast it grabs and lets go". Like the ATTACK step it reads the drawn note: no sound needed, so it completes
    // stopped and on the web, and Show me can do it. It ends on 30 ms, the opening value the SINE steps quote.
    // ATTACK 0.5 ms (where the ATTACK step ends) and THRESH −40 are keeps: the NOTICE's "lower in volume than at
    // 30 ms" is the held part still turned down by what the loud start needed (GR 11.4 dB against 9.0 at the
    // end of the held part; 6.8 dB left when the note ends, back under 0.5 dB only 2.1 s after it began). The
    // next step picks SINE and ATTACK 5 ms while this NOTICE is still on its card: the BURST requirement is
    // handed off there (noticeRequires), and keeps are never judged for a NOTICE.
    {
      id: 'compression.release',
      doneLine: 'You picked RELEASE 500 ms, then 30 ms.',
      done: { all: [{ param: 'thresh', eq: -40 }, { param: 'attack', eq: 0.5 }, { seq: [{ param: 'release', eq: 500 }, { param: 'release', eq: 30 }] }] },
      keep: [
        { rule: { param: 'thresh', eq: -40 }, hint: 'First, drag the THRESH slider to −40 dB.' },
        { rule: { param: 'attack', eq: 0.5 }, hint: 'First, tap SPEED and, under ATTACK, pick 0.5 ms FAST.' },
      ],
      requires: [NEEDS.burst, NEEDS.ratio4, NEEDS.makeup0],
      tapTargets: ['lane:thresh', 'key:env', 'chip:attack', 'chip:release'],
      anchor: ['key:env', 'comp.gr', 'comp.out'],
      noticeAnchor: ['comp.gr', 'comp.out'],
    },
    // 4 · "Tap SPEED and, under ATTACK, pick 5 ms. Then set SOURCE to SINE
    // 440 Hz, RATIO to 4:1 MEDIUM (the opening again, owner 2026-12-05) and THRESH to −30 dB. Then drag THRESH up to
    // −20 dB." The GR readout on the tone (the MODEL while stopped): no ▶ needed. THRESH moves in whole
    // dB: tol 0.5 accepts exactly −30, then −20 (the NOTICE's numbers: −29
    // reads 6.8, −31 8.3; at −20 the tone no longer crosses).
    {
      id: 'compression.threshold',
      doneLine: 'You moved THRESH from −30 dB up to −20 dB.',
      done: {
        all: [
          { param: 'attack', eq: 5 },
          { state: 'source', eq: 'sine' },
          { param: 'ratio', near: 4, tol: 0.25 },
          { seq: [{ param: 'thresh', near: -30, tol: 0.5 }, { param: 'thresh', near: -20, tol: 0.5 }] },
        ],
      },
      requires: [NEEDS.sine],
      tapTargets: ['key:env', 'chip:attack', 'key:src', 'chip:src', 'lane:ratio', 'lane:thresh'],
      anchor: ['lane:thresh', 'bezel:thresh', 'bezel:gr', 'comp.out', 'comp.gr'],
      noticeAnchor: ['bezel:gr', 'comp.ladder', 'comp.gr'],
    },
    // 5 · "Drag THRESH back down to −30 dB. Then tap RATIO and pick 2:1
    // GENTLE, 4:1 MEDIUM, 8:1 STRONG and 20:1 ALMOST A WALL, in that order."
    // The DO asks for −30 itself (step 3 leaves THRESH at −20), so no THRESH
    // keep. At −31 the tone goes 11 dB over, so "never past 10 dB" needs
    // exactly −30. No ▶ needed (the readout shows the MODEL while stopped).
    {
      id: 'compression.ratio',
      doneLine: 'You moved RATIO from 2:1 up to 20:1.',
      done: {
        all: [
          { param: 'thresh', near: -30, tol: 0.5 },
          { seq: [{ param: 'ratio', near: 2, tol: 0.25 }, { param: 'ratio', near: 4, tol: 0.25 }, { param: 'ratio', near: 8, tol: 0.25 }, { param: 'ratio', near: 20, tol: 0.5 }] },
        ],
      },
      requires: [NEEDS.sine],
      tapTargets: ['lane:thresh', 'lane:ratio'],
      anchor: ['lane:thresh', 'bezel:thresh', 'lane:ratio', 'bezel:ratio', 'bezel:gr', 'comp.gr'],
      noticeAnchor: ['bezel:gr', 'comp.ladder', 'comp.gr'],
    },
    // 6 · "Tap MAKEUP and pick +6 dB from its row of settings." OUT grows on
    // any source; "GR stays the same" reads on the GR readout, playing or stopped (the MODEL): no ▶ needed.
    {
      id: 'compression.makeup',
      doneLine: 'You set MAKEUP to +6 dB.',
      done: { param: 'makeup', near: 6, tol: 0.25 },
      requires: [],
      tapTargets: ['lane:makeup'],
      anchor: ['lane:makeup', 'bezel:gr', 'comp.out'],
      noticeAnchor: ['comp.out', 'bezel:gr', 'comp.gr'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04: the guide ended with "the user ... being dropped off on the starting screen again".
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  // ATTACK and RELEASE live in the SPEED tray; ▶, the source and its tempo have keys of their own.
  paramControls: { attack: 'env', release: 'env', source: 'src', playing: 'play', tempo: 'src' },
  labels: { thresh: 'THRESH', ratio: 'RATIO', env: 'SPEED', attack: 'ATTACK', release: 'RELEASE', makeup: 'MAKEUP', src: 'SOURCE' },
  introduces: ['display', 'bezel:thresh', 'bezel:ratio', 'bezel:gr', 'lane:thresh', 'key:thresh', 'lane:ratio', 'key:ratio', 'key:env', 'lane:makeup', 'key:makeup', 'key:src', 'play'],
};
