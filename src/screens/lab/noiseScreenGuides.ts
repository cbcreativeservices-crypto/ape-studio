/**
 * Noise Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts).
 *
 * The lab is ONE LabShell screen with three tabs, so the guides are keyed by
 * the shell's tab id:
 *   explore — the rack: the five-slope chart, the COLOR / SLOPE / OUT
 *             readouts, the COLOR tray + SPKR dock keys, the header ▶, LAB
 *             NOTES (two CHECK YOURSELF questions);
 *   learn   — the reading page (the guided lesson in full);
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts NOISE).
 * The CHECK tab ends on FINISH · SEE WHAT'S LEFT › (LabShell's `checkEnd`,
 * LabCheckEnd): the what's-left page. Its line is in check.control
 * (owner ruling 2026-12-02, labsSound [LEAD]; the FM guide's sentence).
 *
 * Every name is the on-screen name in NoiseLabScreen.tsx (bezel keys, dock
 * labels, chip labels, section heads, the chart's tick labels). The chart has
 * NO dB scale printed on it, so no TRY THIS quotes a level off the chart —
 * only the SLOPE readout (dB/OCT, from the COLORS table) and what the lines
 * visibly do. OUT is not quoted either: on every engine with the native
 * high-pass (version ≥ 4) it reads −20 dBFS for all colors, on older ones the
 * guard lowers pink and brown, so a per-color OUT figure would be true on
 * one build only. SPKR + BROWN: the drawn line is −6·log2(f/1k) plus the
 * 2nd-order 150 Hz high-pass, whose slope reaches +6 dB per octave exactly
 * at the corner, so the brown line peaks at the amber marker and falls to
 * its left. test/screenGuide_noise_20261031.test.ts pins the names and that
 * maths.
 *
 * STEPPED: each section must fit SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers. */
export type NoiseScreenId = 'explore' | 'learn' | 'check';

export const NOISE_SCREEN_GUIDES: Record<NoiseScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      // NOI-04 (owner 2026-11-15, "build waves 1 thru 3"): a hiss with no note, used on purpose; no dB per octave first.
      learning: 'Noise here is a hiss with no note; engineers use it on purpose to test speakers and rooms. Its color is its tilt, from rumble to bright hiss.',
      // A first step that needs no sound (novice audit 2026-11-14), then the sound.
      start: 'Tap COLOR and step through BROWN, PINK, WHITE, BLUE and VIOLET: watch the line tilt and SLOPE change. Then pick PINK, tap ▶, and tap WHITE while it plays to hear the hiss rise.',
    },
    seeing: [
      'Level per hertz against frequency: 20 Hz at the left, 20k at the right, rumble to hiss; up is louder. Five straight lines, one per color, cross at the dot at 1 kHz.',
      'The selected line is bright; a faint trace on it shimmers while noise plays.',
      'Readouts: COLOR, SLOPE (tilt, dB per octave), OUT (level sent, dBFS). Note under the display: idealized slopes, not measured; with SPKR, the 150 Hz high-pass filter.',
    ],
    control: [
      '▶ in the header plays the selected noise; ■ stops it. A tap on the chart does the same.',
      'Tap COLOR for WHITE, PINK, BROWN, BLUE or VIOLET, each chip in its own color with a line on its character. The tray stays open while noise plays. Long-press a chip for its lesson entry.',
      'Tap SPKR to see the selected color as the phone speaker gets it, after a 150 Hz high-pass (faint amber line) that cuts deep lows. The five lines dim; a bright curve is the filtered color. The key lights while it’s on.',
      'Below the rack, LAB NOTES: WHAT YOU’RE SEEING, the speaker filter, OUTPUT LEVEL, two CHECK YOURSELF questions and the ⓘ GUIDED LESSON. ▴ HIDE DISPLAY gives them room; ⤢ FULL SCREEN enlarges the chart.',
    ],
    changes: [
      'Each octave up spans twice the hertz. WHITE (0 dB/OCT) has equal energy per hertz, so each octave up holds twice the energy: it sounds bright.',
      'PINK (−3 dB/OCT) cancels that doubling: every octave holds equal energy, so it sounds even.',
      'BROWN (−6) piles energy into the lows: rumble. BLUE (+3) and VIOLET (+6) tilt the other way, into hiss.',
      'Noise has no pitch: a color changes only the balance of low and high.',
    ],
    teaches: [
      'A noise color is a spectral slope in dB per octave: white 0, pink −3, brown −6, blue +3, violet +6.',
      'Why white sounds bright and pink balanced: hearing works in octaves, not equal slices of hertz.',
      'Why pink is the test noise for rooms and speakers: it reads flat on an octave-band analyzer (this per-hertz chart shows it at −3).',
      'A phone’s 150 Hz high-pass cuts much of brown’s rumble and little of violet.',
    ],
    tryThis: [
      'Tap ▶ on PINK, then tap WHITE while it plays: SLOPE goes from −3 to 0 dB/OCT, the line goes flat, and the sound turns brighter and hissier.',
      'Step BROWN, PINK, WHITE, BLUE, VIOLET: the line tips from falling to rising and the sound slides from rumble to hiss. Every line still crosses the dot at 1 kHz.',
      'Pick BROWN and turn SPKR on: the line rises to the amber marker (150 Hz), then falls away to its left. The phone speaker gets far less of that rumble.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The names and slopes of the five noise colors, plus three ideas you’ll meet again in other labs: the noise floor, signal-to-noise ratio (SNR) and masking.',
      start: 'Open COMMON MISTAKES and CONTROLS: read the first mistake and the BROWN entry. Then open EXPLORE, play WHITE, switch to PINK and hear which sounds more even.',
    },
    seeing: [
      'You’re on the LEARN tab: this lab’s guided lesson as one page to read. Only ▶ in the header plays or stops the sound.',
      'First, what the lab is. Then CONTROLS: the display, the five colors from WHITE to VIOLET, Gray, and real-world noises such as HVAC (heating, ventilation, air conditioning), hum and buzz.',
      'Then COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT — slope, SNR (signal-to-noise ratio) and masking.',
    ],
    control: [
      'Scroll to read. The tabs under the title switch between LEARN, EXPLORE and CHECK.',
      'On EXPLORE, ⓘ GUIDED LESSON at the end of LAB NOTES opens this lesson as a sheet over the rack.',
      'On EXPLORE, long-press COLOR, a color chip, SPKR or the COLOR or SLOPE readout — or tap the ⓘ after the readouts — to open just that entry.',
    ],
    changes: [
      'Nothing on this page moves — it is the reference for what EXPLORE shows.',
      'EXPLORE plays only WHITE, PINK, BROWN, BLUE and VIOLET. Gray and the real-world noises are here to read. Where a line mentions a spectrogram, that display is in other tools, not this lab.',
      'The noise floor, SNR and masking lines are ideas to carry into other labs; this lab has no control for them.',
    ],
    teaches: [
      'The names and slopes of the noise colors, and the words noise floor, SNR and masking.',
      'Common mix-ups, such as expecting white noise to sound neutral.',
      'Real noises such as HVAC, hum and buzz each have their own spectrum, and SNR says how far a signal sits above the noise.',
    ],
    tryThis: [
      'Open COMMON MISTAKES and read its first line, then on EXPLORE play WHITE and switch to PINK: pink sounds the more even of the two.',
      'Open CONTROLS and read the BROWN entry, then on EXPLORE play BROWN: SLOPE reads −6 dB/OCT and the sound is a low rumble.',
    ],
  },

  // ── CHECK — CHECK YOUR UNDERSTANDING ──────────────────────────────────────
  check: {
    intro: {
      learning: 'A review of the noise colors: why equal energy per hertz sounds bright, how steeply each color tilts, and why pink suits room and speaker tests.',
      start: 'Unsure what SLOPE means? Open EXPLORE first, tap VIOLET and watch SLOPE and the line. Then come back and answer the four questions.',
    },
    seeing: [
      'CHECK YOUR UNDERSTANDING: four questions on this lab. Get every one right to complete the lab.',
      'They ask why white noise sounds bright, how fast pink falls, which color is the rumble, and why pink is the standard test noise.',
    ],
    control: [
      'Tap an answer. Right: it turns green, its number turns to ✓ and CORRECT explains why. Wrong: NOT QUITE — TRY ANOTHER says what to look at again; a second wrong pick also shows the explanation.',
      'The tabs under the title go to LEARN or EXPLORE.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows the check’s status and the way back to labs.',
    ],
    changes: [
      'Answers already right stay right if you switch to LEARN or EXPLORE and come back; leaving the lab before the last one is right starts the check over.',
      'Get all four right and the check is passed; the page says so. A pass is kept: you never need to take the check twice.',
    ],
    teaches: [
      'Energy per hertz and energy per octave are two different ways to measure where a noise’s energy sits.',
      'One number, the slope in dB per octave, defines each color and decides where its energy sits.',
    ],
    tryThis: [
      'Unsure what a slope is? Before you start, go to EXPLORE and tap COLOR, then VIOLET: SLOPE reads +6 dB/OCT and the line climbs. Each color has its own slope, taught in LEARN.',
      'For the white-noise question, play WHITE and then PINK on EXPLORE and listen to where the hiss sits.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function noiseScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? NOISE_SCREEN_GUIDES[mode] : undefined;
}
