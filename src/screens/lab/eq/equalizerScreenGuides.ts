/**
 * Equalizer (the audible one-band FX lab, route EqLab, labId 'eq') —
 * "explain this screen" content (owner 2026-10-31, Screen Guide rollout;
 * standard = wave/waveScreenGuides.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + eqConfig in fxLabConfigs.tsx)
 * with three tabs, so the guides are keyed by the shell's tab id — the same
 * shape as the sibling effect labs (chorusScreenGuides.ts and others):
 *   explore — the rack: the animated EqFlow hero (fxAnim), the bezel
 *             (TYPE · FREQ · GAIN · Q), the dock (FREQ slider · TYPE · GAIN
 *             slider · Q slider · SOURCE), the header ▶, LAB NOTES (DESIGNED RESPONSE + its
 *             caption, THE AUDIO PATH, two CHECK YOURSELF cards, ⓘ GUIDED
 *             LESSON);
 *   learn   — the reading page (the 'eq' guided lesson in full);
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts EQ, five
 *             questions). The SAME labId 'eq' check is rendered on the EQ Lab
 *             menu, so passing it in either place shows complete in both, and
 *             it is what completes the EQ Lab (trainingLabKeys tr_eq).
 *
 * Names are the on-screen names read from code; every TRY THIS number is what
 * the screen prints at that setting (the caption is eqConfig.heroCaption).
 * test/screenGuide_equalizer_20261031.test.ts pins the names and numbers.
 *
 * Wired in fxLabConfigs.tsx: eqConfig carries `guide: equalizerScreenGuide`
 * and `accuracy: false` (a concept lab: designed response, teaching model,
 * uncalibrated test audio — no live mic, no real-world measurement).
 *
 * Copy rules: plain language; KNOWLEDGE, never skills; no brand names; no
 * "N of total"; "suggest" never "recommend"; no build notes in learner text.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers (LEARN, EXPLORE and — because labId 'eq'
 *  has an understanding check — CHECK). */
export type EqualizerScreenId = 'explore' | 'learn' | 'check';

export const EQUALIZER_SCREEN_GUIDES: Record<EqualizerScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'How one EQ band changes a sound: TYPE picks the shape, FREQ its center frequency, GAIN how much it turns up or down, and Q how wide it reaches.',
      start: 'Drag the FREQ slider and watch the band and its dot move on the FREQUENCY GRAPH. The wave on OUT changes with it. Tap Q and drag its slider. Then tap ▶ to hear PINK NOISE through the EQ.',
    },
    seeing: [
      'The moving picture is a model, not a meter: the SOURCE sound goes IN, through the green EQ, and OUT. A boost (the band turned up) makes the sound louder and its wave bigger. A cut (turned down) does the opposite.',
      'Under it, the FREQUENCY GRAPH runs from 20 Hz to 20 kHz. Above NO CHANGE is louder, below is quieter. Its dot is the band’s center frequency.',
      'The frame shows the band’s TYPE, FREQ, GAIN and Q.',
    ],
    control: [
      'Drag the FREQ slider to set the center frequency anywhere from 100 Hz to 8 kHz.',
      'Tap TYPE to pick the shape: PEAK (BELL), LOW SHELF, HIGH SHELF, HIGH-PASS or LOW-PASS. Each comes with a one-line description.',
      'Tap GAIN or Q to put its slider above the keys. GAIN runs from −12 dB to +12 dB. Q runs from Q 0.7 WIDE to Q 8.0 NARROW.',
      'Tap SOURCE for PINK NOISE, SINE 440 Hz or WHITE NOISE, then ▶ at the top right (or tap the display) to hear it through the EQ. Change any control while it plays.',
      'Long-press a control for its GUIDED LESSON entry. Below the dock, read DESIGNED RESPONSE and open THE AUDIO PATH in LAB NOTES, then try the two CHECK YOURSELF cards.',
    ],
    changes: [
      'FREQ moves the band and its dot to the left or right.',
      'GAIN sets how far a bell or shelf rises or falls. HIGH-PASS and LOW-PASS lock it: they cut on a fixed slope.',
      'Q sets a bell’s width, 0.7 wide to 8.0 narrow. On LOW-PASS a high Q adds a bump before the cutoff (where the cut starts); this HIGH-PASS locks Q.',
      'The graph shows what the band is set to do, not what your speaker plays.',
    ],
    teaches: [
      'What one EQ band does — shape, center frequency, gain and Q — seen and heard together. This band is parametric; a graphic band fixes frequency and width and moves only gain.',
      'Pass filters have no gain: they remove one end on a fixed slope.',
      'A shelf moves everything below or above FREQ; a bell only the frequencies around it.',
      'Narrow Q is surgical, for one problem frequency; wide Q is a broad, musical move.',
    ],
    tryThis: [
      'Drag the Q slider to Q 8.0 NARROW: the band turns thin and the caption under DESIGNED RESPONSE reads +6 dB at 1 kHz, Q 8.',
      'Switch TYPE to HIGH-PASS: GAIN and Q turn gray and read LOCKED. Tap GAIN to read why — a pass filter has no gain.',
      'Pick PINK NOISE, tap ▶ and sweep FREQ from bottom to top: you hear the boost move from low to high. For the low end use headphones or full-range speakers: a phone speaker can’t reproduce deep bass.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The words of EQ — filter type, frequency, gain, Q, bandwidth and slope — and which key on the EXPLORE rack each one names.',
      start: 'Open CONTROLS and read the Q entry first. Then open EXPLORE, play PINK NOISE and drag Q between 0.7 WIDE and 8.0 NARROW to hear what you just read.',
    },
    seeing: [
      'You’re on the LEARN tab: the Equalizer guided lesson as one page to read. Nothing here plays.',
      'First what an equalizer is, then CONTROLS: the display, TYPE, FREQ, GAIN and Q.',
      'It ends with COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT.',
    ],
    control: [
      'Scroll to read. The tabs under the title switch to EXPLORE (the live rack) and CHECK (the questions that complete the lab).',
      'On EXPLORE, ⓘ GUIDED LESSON at the end of LAB NOTES opens this same lesson as a sheet; long-press a key or readout there to open just its entry.',
    ],
    changes: [
      'Nothing on this page moves; it is the reference for what EXPLORE shows.',
      'Each CONTROLS entry is named for its key on EXPLORE: TYPE, FREQ, GAIN and Q.',
      'The ranges are the rack’s: FREQ 100 Hz to 8 kHz here (EQs reach about 20 Hz to 20 kHz), GAIN −12 to +12 dB, Q 0.7 WIDE to 8.0 NARROW.',
    ],
    teaches: [
      'The words for EQ: filter type, frequency, gain, Q, bandwidth, slope.',
      'Why a narrow-boost sweep finds a problem but the fix is usually a cut, and why a flat analyzer reading is not the goal.',
      'Q = center frequency ÷ bandwidth. Slopes of 6, 12, 18 or 24 dB per octave come from 1 to 4 poles (the filter’s order).',
    ],
    tryThis: [
      'Open CONTROLS and read the Q entry, then on EXPLORE play PINK NOISE and drag Q between 0.7 WIDE and 8.0 NARROW: a wide Q changes the overall sound, and a narrow Q rings.',
      'Open COMMON MISTAKES and read the line on boosting, then on EXPLORE compare GAIN at +6 dB and −6 dB at the same FREQ.',
    ],
  },

  // ── CHECK — the questions that complete the lab ───────────────────────────
  check: {
    intro: {
      learning: 'The five ideas behind one EQ band, reviewed as questions: Q and width, clearing low rumble, graphic against parametric, slope, and cutting before boosting.',
      start: 'Answer each question in turn. Unsure? Switch to LEARN first and open CONTROLS or FORMULA / CONCEPT and reread that idea, then come back.',
    },
    seeing: [
      'You’re on the CHECK tab: CHECK YOUR UNDERSTANDING for the Equalizer — five questions, four answers each.',
      'A line under the heading says how many questions are still to get right. A ✓ replaces a question’s number once you answer it right.',
    ],
    control: [
      'Tap an answer. Right: it turns green and CORRECT explains why. Wrong: NOT QUITE — TRY ANOTHER says what to look at again; a second wrong pick also shows the explanation.',
      'Once you answer a question right, it stays marked right.',
      'The tabs under the title go to LEARN or EXPLORE at any time.',
    ],
    changes: [
      'The questions cover Q and width, clearing low rumble, graphic against parametric, slope, and cutting before boosting.',
      'Get all five right and the card reads Check passed. The EQ Lab menu asks the same five, so passing here completes the EQ Lab too.',
    ],
    teaches: [
      'How the Q number relates to how wide a band reaches, and which filter shape clears low rumble.',
      'What sets a graphic EQ band apart from a parametric one.',
      'What a dB-per-octave slope measures, and why engineers often cut before they boost.',
    ],
    tryThis: [
      'Before the Q question, switch to LEARN, open CONTROLS and reread the Q entry.',
      'For the slope question, switch to LEARN and open FORMULA / CONCEPT, where filter slopes are given in dB per octave.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function equalizerScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? EQUALIZER_SCREEN_GUIDES[mode] : undefined;
}
