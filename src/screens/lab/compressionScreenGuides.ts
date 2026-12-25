/**
 * Compression Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts, LabShell pattern =
 * chainScreenGuides.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + fxLabConfigs compConfig) with
 * three tabs, so the guides are keyed by the shell's tab id:
 *   explore — the rack: the animated flow display (IN ▸ COMP ▸ OUT) with the GR
 *             ladder, the THRESH / RATIO / GR readouts, the THRESH fader and
 *             the RATIO / SPEED / MAKEUP / SOURCE keys, LAB NOTES;
 *   learn   — the guided lesson as one reading page;
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts COMPRESSION).
 *
 * Every name is the on-screen name (fxLabConfigs compConfig, FxLabScreen,
 * fxAnim DynamicsFlow, fxViz GrLadder / GrMeter / TransferCurveGraph). Every
 * GR number in TRY THIS was worked out from the engine (Effects.hpp
 * DynamicsEffect: a peak detector with the ATTACK / RELEASE time constants,
 * GR = (detector − threshold) × (1 − 1/ratio)) on the lab's own sources —
 * SINE 440 Hz and CLICK 120 at −20 dBFS peak — on BOTH routes (headphones,
 * and the phone speaker's 150 Hz high-pass), and the test re-runs it sample
 * by sample:
 *   (RELEASE 30 since 2026-12-02; the test re-runs the numbers below)
 *   SINE 440, THRESH −30, 4:1, 5/30 ms    → GR 6.4                "about 6"
 *   … THRESH −20 and above               → GR 0.0
 *   RATIO 2:1 / 8:1 / 20:1 at −30         → 4.2 / 7.4 / 8.1       "4 / 7 / 8"
 *   CLICK 120, THRESH −40 (the opening setting, D41 fix 2026-11-01),
 *     ATTACK 5 ms                         → kicks to ~5.5 dB, back to 0.0;
 *                                            the 50 ms poll catches it 2.8–5.5
 *                                            dB after the peak → "about 3–5"
 *   … ATTACK 50 ms PUNCH                  → 0.0 (the 5 ms click is over before
 *                                            the detector reaches −40)
 *   CLICK 120 at THRESH −30 / ATTACK 5 ms → 0.0 (the detector peaks at
 *     −32.7 dBFS) — why the lab no longer opens at −30: GR never moved on
 *     first play.
 * The CLICK drawing is the REAL click (D41 J4, 2026-11-01): fxAnim walks the
 * generator's 5 ms ping through the engine's detector on its 48 kHz grid
 * (it used to draw a 90 ms DRUM-HIT MODEL that clamped ~14 dB while the meter
 * kicked ~5.5). So the drawn detector peaks where GR does (5.5 dB at the
 * start), and the drawn click is the engine's real output: about 1 dB under
 * the dotted outline at ATTACK 5 ms (GR peaks at the end of the ping, after
 * its loudest moment), about 10 dB at 0.5 ms FAST, untouched at 50 ms PUNCH.
 * Owner review 2026-12-01: the display ZOOMS IN on one click (fxAnim
 * CompFlow, 1 ms a division), so that shape is seen sample by sample, and
 * the GR graph under it (0–15 dB) scrolls with NOW at its right.
 * BURST FIRST (owner 2026-12-02, "Yes, use BURST"): the 5 ms CLICK is over
 * before any ATTACK slower than 0.5 ms acts, so the lab opens on the engine's
 * 50 ms TONE BURST. At THRESH −40, 4:1, RELEASE 30 (owner 2026-12-02: the
 * lab opens at 30 ms, so the GR is back at 0 dB before the next burst) its
 * GR PEAK is 14.6 / 12.7 / 8.1 / 1.5 dB at ATTACK 0.5 / 5 / 25 / 100 ms (the
 * test re-runs it). ONE BURST EVERY 3 SECONDS (owner 2026-12-02): the screen paces
 * the engine's burst, and on the display each burst travels IN, through
 * COMP, to OUT, in slow motion, its GR dip travelling under it.
 * 2026-12-03: THE SOUND EVENT IS NOW ONE NOTE WITH A REAL ADSR SHAPE (owner:
 * "Real ADSR, true GR"), a short loud start and a held part: GR PEAK 15.0 /
 * 14.8 / 9.0 / 9.0 dB at ATTACK 0.5 / 5 / 50 / 100 ms; at 50 ms PUNCH (owner 2026-12-05) the loud
 * start gets through and the held part after it is turned down. The
 * numbers table is in walks/compressionWalk.ts; the numbers above are history.
 * The bezel prints GR as "x.x dB" (FxLabScreen), the meter in LAB NOTES as
 * "−x.x dB". Change a label, a default or the source level → update this
 * file; test/screenGuide_compression_20261031.test.ts pins names + numbers.
 *
 * STEPPED: each section fits SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers. */
export type CompressionScreenId = 'explore' | 'learn' | 'check';

export const COMPRESSION_SCREEN_GUIDES: Record<CompressionScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'How a compressor turns down only the level above the threshold, by the ratio, and how attack and release set how fast it grabs and lets go.',
      start: 'Drag THRESH down: each sound event comes out lower in volume, shown smaller on OUT, and the GR (gain reduction) graph dips deeper. Then tap ▶ to hear SOUND EVENT 1 kHz go through the compressor.',
    },
    seeing: [
      'Each sound event goes IN, through COMP, and comes OUT lower in volume, shown smaller; the GR graph dips to show how much. The dashed line is THRESH.',
      'THRESH and RATIO show your settings. GR is gain reduction, the dB being turned down now (MODEL if stopped); the GR meter at the right shows the same.',
      'The 0.8 s SOUND EVENT is a model: a note, loud at first, then fading. THRESH is one line across IN and OUT.',
    ],
    control: [
      'Tap ▶ in the header or the display to play the SOURCE through the compressor; ■ stops it. Drag the THRESH slider from −50 to −10 dB.',
      'RATIO: drag from 1:1 to 20:1. SPEED: ATTACK, how fast it grabs (0.5 ms FAST to 100 ms); RELEASE, how fast it lets go.',
      'The GR graph follows the sound event on OUT: THRESH and RATIO change how deep it dips (how much is turned down). GR PEAK shows the deepest point.',
      'Drag MAKEUP from 0 to +12 dB. Tap SOURCE for SOUND EVENT 1 kHz, CLICK 120, SINE 440 Hz or PINK NOISE.',
      'Long-press any key or readout for its lesson entry. Below, LAB NOTES holds the GAIN REDUCTION meter, the DESIGNED RESPONSE curve, THE AUDIO PATH, two CHECK YOURSELF questions and the GUIDED LESSON.',
    ],
    changes: [
      'Only level over the threshold is turned down: at 4:1, every 4 dB over comes out as 1 dB over (12 dB over comes out as 3).',
      'ATTACK is how fast it grabs, RELEASE how fast it lets go. At the start (ATTACK 0.5 ms FAST, RELEASE 30 ms) GR PEAK reads 15.0 dB.',
      'MAKEUP raises the output; GR stays the same.',
      'Every SOURCE peaks near −20 dBFS, so a THRESH at −20 dB or higher does nothing.',
    ],
    teaches: [
      'Threshold, ratio, attack, release and makeup are the settings most compressors share; GR shows you it is working.',
      'Compression narrows the gap between loud and soft; makeup brings the overall level back.',
      'A gate or expander works on the other side of the threshold, below it. A limiter is compression with the ratio turned all the way up.',
    ],
    tryThis: [
      'Set SOURCE to SINE 440 Hz, tap ▶ and put THRESH at −30 dB: GR stays at about 7 dB. Drag THRESH up to −20 dB: GR falls to 0.0, because the tone no longer crosses the threshold.',
      'Back at −30 dB, drag RATIO: 2:1 about 5 dB, 4:1 about 7, 8:1 about 8, 20:1 about 9 — never more than 10 dB, which is how far the tone’s peaks go over the threshold.',
      'On SOUND EVENT 1 kHz at THRESH −40 dB, step ATTACK from 0.5 ms FAST to 50 ms PUNCH: the loud start comes out about 13 dB louder and GR PEAK falls from 15.0 to 9.0 dB. The held part stays turned down.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The language of compression, the formula behind gain reduction, why a bigger GR number is not the goal, and why you compare at matched level.',
      start: 'Open FORMULA / CONCEPT and work out 12 dB over the threshold at 4:1. Then switch to EXPLORE and play SINE 440 Hz at THRESH −30 dB to see GR at work.',
    },
    seeing: [
      'This is the Compression lab’s guided lesson as one page to read. Nothing on it moves, but ▶ in the header still plays or stops the sound.',
      'It starts with what a compressor is. Then CONTROLS: one entry each for the display, THRESH, RATIO, ATTACK, RELEASE, MAKEUP and the GR meter.',
      'It ends with COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT.',
    ],
    control: [
      'Scroll to read. Use the tabs under the title to switch between LEARN, EXPLORE (the live compressor) and CHECK (four questions).',
      'On EXPLORE, long-press any key or readout to open just its entry. ⓘ GUIDED LESSON at the end of LAB NOTES opens this whole lesson.',
    ],
    changes: [
      'Read an entry in CONTROLS, then switch to EXPLORE: each one explains a slider, key or readout you can try there.',
      'FORMULA / CONCEPT: above the threshold, gain reduction = (input − threshold) × (1 − 1/ratio); below it, nothing changes.',
      'Some COMMON MISTAKES lines name a setting pushed too far (attack too fast, release too fast, too much ratio) and say what you hear.',
    ],
    teaches: [
      'The words of compression: threshold, ratio, attack, release, makeup gain, gain reduction, and the knee (how gently compression starts around the threshold).',
      'Why a bigger GR number is not the goal, and why a fair comparison matches the levels first: louder tends to sound better.',
      'How gain reduction grows both with how far a sound goes over the threshold and with the ratio.',
    ],
    tryThis: [
      'Work the formula: 12 dB over at 4:1 → 12 × (1 − 1/4) = 9 dB of gain reduction, so the output sits 3 dB over the threshold. CHECK asks the same kind of question.',
      'Open COMMON MISTAKES and read the line on attack, then on EXPLORE play SOUND EVENT 1 kHz at THRESH −40 dB: ATTACK 0.5 ms FAST turns the whole sound event down; 50 ms PUNCH lets its start through.',
    ],
  },

  // ── CHECK — the understanding check ───────────────────────────────────────
  check: {
    intro: {
      learning: 'A review of compression’s core ideas: ratio arithmetic, what happens below the threshold, what attack changes, and what makeup gain is for.',
      start: 'Read the first question, on ratio, and tap an answer. If one stumps you, use the tabs to look it up on LEARN or try it on EXPLORE, then come back.',
    },
    seeing: [
      'This is CHECK YOUR UNDERSTANDING: four questions on compression — ratio math, a signal below the threshold, attack, and makeup gain.',
      'A ✓ replaces a question’s number once you get it right. The line under the title says how many questions you still need to get right.',
    ],
    control: [
      'Tap an answer. Right: it turns green and CORRECT explains why. Wrong: NOT QUITE — TRY ANOTHER says what to look at again; a second wrong pick also shows the explanation.',
      'Nothing is scored. Use the tabs to switch to LEARN or EXPLORE at any time to look up a compressor setting.',
    ],
    changes: [
      'A first wrong pick gets a pointer, not the answer, so you still work it out.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows what is left in this lab.',
      'Get all four right and the check is passed. A pass is kept: you never need to take the check twice.',
    ],
    teaches: [
      'How a ratio shrinks the dB that go over the threshold, and what a compressor does to sound that stays under it.',
      'What attack time changes about a drum hit, and what makeup gain is for.',
    ],
    tryThis: [
      'Stuck on the ratio question? On EXPLORE, play SINE 440 Hz at THRESH −30 dB and drag RATIO from 2:1 to 20:1: GR grows from about 5 to 9 dB, so less of the level over the threshold comes out.',
      'Unsure what happens below the threshold? Open FORMULA / CONCEPT on LEARN, or long-press THRESH on EXPLORE to open its lesson entry.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function compressionScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? COMPRESSION_SCREEN_GUIDES[mode] : undefined;
}
