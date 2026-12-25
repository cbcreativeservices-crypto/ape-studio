/**
 * Stereo Imaging Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + stereoConfig in
 * fxLabConfigs.tsx) with three tabs, so the guides are keyed by the shell's
 * tab id:
 *   explore — the rack: the animated signal-flow display (IN ▸ · M/S WIDTH ·
 *             ▸ OUT, and under it the graph of the SIDE), the WIDTH / PAN / BASS / MONO CHECK readouts, the WIDTH fader and the
 *             PAN / BASS / MONO CHECK / SOURCE keys, LAB NOTES (DESIGNED RESPONSE:
 *             goniometer + CORRELATION, THE AUDIO PATH, two CHECK YOURSELF);
 *   learn   — the reading page (the guided lesson 'stereo' in full);
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts STEREO),
 *             ending on FINISH · SEE WHAT'S LEFT › (STEREO_END_GUIDE).
 *
 * Every name is the on-screen name in fxLabConfigs.tsx (stereoConfig),
 * FxLabScreen.tsx, fxAnim.tsx (StereoFlow), fxViz.tsx (LissajousGraph),
 * LabShell.tsx, RackUnit.tsx and LabUnderstandingCheck.tsx.
 *
 * Every number in TRY THIS was worked out from LissajousGraph's own maths (the
 * width lab's test tone: R lags L by STEREO_TEST_LR_RAD = 1.1 rad). With
 * c = cos 1.1 = 0.4536 and w = WIDTH ÷ 100, the drawn correlation is
 *   (1 + c − w²(1 − c)) ÷ (1 + c + w²(1 − c))
 * → +1.00 at 0%, +0.83 at 50%, +0.45 at 100%, −0.20 at 200% (it crosses 0
 * near 163%, so this tone can never read near −1). PAN is the engine's
 * constant-power law (Effects.hpp StereoEffect; fxAnim mirrors it): at L the
 * right output is 0 and the left is ×√2 (+3 dB). The test re-runs them.
 *
 * Deliberately NOT claimed (screen-code notes for the auditors): the
 * DESIGNED RESPONSE goniometer is drawn from WIDTH and SOURCE only (PAN and
 * MONO-FOLD do not reach LissajousGraph), so no step reads the goniometer
 * after a fold or a pan. The flow display (StereoFlow, 2026-12-05) adds L and R
 * BEFORE the pan, as the engine does.
 *
 * STEPPED: each section must fit SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text. test/screenGuide_stereo_20261031.test.ts pins it.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers (it has an understanding check). */
export type StereoScreenId = 'explore' | 'learn' | 'check';

export const STEREO_SCREEN_GUIDES: Record<StereoScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'How stereo splits into MID (what L and R share) and SIDE (what differs), why widening turns up the SIDE, and why the SIDE cancels in mono.',
      // ST-04 + SH-11 (owner 2026-11-15: "build waves 1 thru 3", D62): a silent first move on
      // WIDTH, then MONO CHECK named for what it is: how a phone speaker hears the mix.
      start: 'Drag WIDTH from 0% to 200% and watch the OUT traces pull apart as the sound grows wider. Then turn MONO CHECK on: the two traces merge into one line. That is how a phone speaker plays your mix.',
    },
    seeing: [
      'Signal flow: IN ▸, the M/S WIDTH stage, ▸ OUT. MID is what L and R share; SIDE is what differs. Amber: L. Blue: R.',
      'IN draws your SOURCE, labeled STEREO: L AND R DIFFER or MONO: SAME NOISE IN L AND R.',
      'The graph shows the SIDE at each frequency.',
      'Readouts: WIDTH, PAN, BASS and MONO CHECK (OFF or ON).',
      'LAB NOTES, DESIGNED RESPONSE: a CORRELATION meter and a goniometer plotting L against R (MID up, SIDE across).',
    ],
    control: [
      'Slide WIDTH (0–200%) to scale the SIDE against the MID. 100% is the image as recorded; double-tap the lane to return there.',
      'PAN: L, CENTER or R, a balance control. At L the right channel is muted and the left is lifted 3 dB. BASS: OFF or 120 Hz. At 120 Hz the SIDE is filtered out below about 120 Hz, so the lows go mono.',
      'MONO CHECK: OFF or ON. ON adds left and right together, the way a phone speaker plays your mix.',
      'SOURCE: PINK NOISE · STEREO, SINE 440 Hz · STEREO, or PINK NOISE · MONO (nothing to widen).',
      'Tap ▶ (top right) or the display to play the source. Long-press any key or readout to read about it. LAB NOTES end with two CHECK YOURSELF questions and ⓘ GUIDED LESSON.',
    ],
    changes: [
      'A stereo signal splits into MID and SIDE, and WIDTH scales only the SIDE.',
      'At 0% there is no SIDE, so the OUT traces become one line. Past 100% the SIDE is louder than recorded: the traces pull apart and CORRELATION falls.',
      'MONO CHECK adds L and R: the SIDE cancels and only the MID survives.',
      'PAN at L or R mutes the other channel and lifts the channel you keep by 3 dB, so the total power stays the same.',
    ],
    teaches: [
      'Stereo width is the balance of SIDE against MID: a widener turns up what differs between the channels.',
      'More width is riskier in mono: what is wide can cancel when L and R are added, as on phone speakers and many PAs.',
      'CORRELATION shows how alike L and R are: +1 is mono, 0 is unrelated, −1 cancels in mono.',
      'PAN here only changes the level of each channel. It adds none of the timing cues your ears also use.',
    ],
    tryThis: [
      'Open LAB NOTES and slide WIDTH: CORRELATION reads +1.00 at 0%, +0.45 at 100% and −0.20 at 200%. The goniometer’s vertical line opens out sideways.',
      'At WIDTH 200%, turn MONO CHECK on: the two OUT traces glide onto one line. All of the width is gone in mono.',
      'Back in stereo, set PAN to L: the blue R trace on OUT goes flat and the amber one grows. The right channel is muted, not moved.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The words and the math behind stereo imaging: Mid and Side, width, mono compatibility, correlation and the phantom center, plus the usual widening mistakes.',
      start: 'Open CONTROLS and read “What the display shows”, then read COMMON MISTAKES. Next, switch to EXPLORE, set WIDTH to 0% and check that CORRELATION in LAB NOTES reads +1.00.',
    },
    seeing: [
      'This is the Stereo Imaging guided lesson as one page to read. ▶ in the header still plays the source you set on EXPLORE.',
      'It starts with what stereo imaging is, then CONTROLS: the display, PAN, WIDTH, Mid gain (M) and Side gain (S), MONO CHECK, BASS and three ADV (advanced) entries.',
      'Then come COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT: the Mid/Side math and what correlation measures.',
    ],
    control: [
      'Scroll to read. Use the tabs under the title to switch between LEARN, EXPLORE and CHECK; EXPLORE is the live rack.',
      'On EXPLORE, ⓘ GUIDED LESSON at the end of LAB NOTES opens this same lesson as a sheet over the rack.',
      'On EXPLORE, long-press WIDTH, PAN, BASS, MONO CHECK or a readout to read just its entry. Long-press a SOURCE choice for that test signal’s own note.',
    ],
    changes: [
      'Nothing on this page moves. Use it to explain what the OUT traces and CORRELATION show you on EXPLORE.',
      'Mid gain (M), Side gain (S) and the ADV entries describe controls you won’t find on EXPLORE. There you have WIDTH, PAN, BASS and MONO CHECK.',
      'The FORMULA builds MID from L + R and SIDE from L − R. WIDTH scales the SIDE, then the two are turned back into L and R.',
    ],
    teaches: [
      'The words: Mid, Side, width, mono compatibility, correlation, and the phantom center (a sound heard between the speakers when L and R match).',
      'The usual mistakes: over-widening, widening the bass, and hearing “wider” when it is only louder.',
      'A suggested starting order from PRO TIPS: bass mono first, then width, then a mono check and the correlation reading.',
    ],
    tryThis: [
      'Open CONTROLS and read “What the display shows”, then on EXPLORE set WIDTH to 0%: in LAB NOTES the goniometer is a vertical line and CORRELATION reads +1.00. That’s mono.',
      'In COMMON MISTAKES, read “It sounds better wider, so the width helped.” Then on EXPLORE, slide WIDTH from 100% to 200%: the OUT traces pull apart and grow. More SIDE is also more level.',
    ],
  },

  // ── CHECK — the understanding check ───────────────────────────────────────
  check: {
    intro: {
      learning: 'A review of stereo imaging: what WIDTH really changes, what mono (L and R added) does to a wide mix, why bass is kept mono, and what correlation warns of.',
      start: 'Read each question and tap a choice. Unsure? Switch to EXPLORE. Move WIDTH and watch CORRELATION, or turn MONO CHECK on and watch the OUT traces. Then come back.',
    },
    seeing: [
      'CHECK YOUR UNDERSTANDING and the lab’s title, then four questions: what WIDTH changes, a fold to mono at 200%, why bass goes mono, and a correlation near −1.',
      'On each card, a right answer turns green, the number becomes ✓, and CORRECT appears above the explanation. A wrong one shows NOT QUITE — TRY ANOTHER above a hint.',
      'When all are right, you see: Every question answered correctly — the check is passed.',
    ],
    control: [
      'Tap a choice. A wrong one shows a hint in amber (a second wrong pick adds the explanation); you can pick another right away.',
      'A right one turns green, locks and shows why it is right. The choices are shuffled, so position never gives the answer away.',
      'Answers already right stay right if you switch to LEARN or EXPLORE and come back. Leave the lab before the last one and the check starts over.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows the check’s status and the way back to labs.',
    ],
    changes: [
      'A right answer shows its explanation; a wrong one tells you what to look at again, so each question adds to what you know about width and mono.',
      'Get all four right and the check is passed.',
      'A pass is kept: come back later and the check shows as already passed.',
    ],
    teaches: [
      'Width and a mono fold both work on the same two parts of a stereo signal: MID and SIDE.',
      'Low frequencies are often kept mono. The 120 Hz used here is a suggested starting point, so check it by ear.',
      'The CORRELATION meter warns you of trouble in mono before anyone folds the mix.',
    ],
    tryThis: [
      'Before you start, push WIDTH to 200% on EXPLORE: CORRELATION reads −0.20. Then think about what a reading near −1 would mean when L and R are added.',
      'Unsure what a mono fold does? On LEARN, open FORMULA / CONCEPT: how MID and SIDE are built from L and R. Then work out what adding L and R leaves.',
    ],
  },
};

/** The what's-left screen (LabShell's LabCheckEnd, passed as `checkEnd`):
 *  FINISH · SEE WHAT'S LEFT › under the CHECK opens it as a full-screen layer
 *  over FxLabScreen (stereoConfig). Every line is true of kit/LabEndScreen
 *  in "credit" mode with the lab's one unit, the understanding check: the row and PRACTICE
 *  AGAIN close the layer (nothing is cleared), DONE · BACK TO LABS leaves. */
export const STEREO_END_GUIDE: ScreenGuide = {
  intro: {
    learning: 'A look back at stereo imaging: how WIDTH changes a stereo mix, what is left after a mono fold, why bass is kept mono, and what CORRELATION warns of.',
    start: 'Read WHERE TO START at the top: it tells you what to do next.',
  },
  seeing: [
    'Under “Where you are” is the lab’s name, then WHAT’S LEFT, or LAB COMPLETE once you’ve passed the check. If saved progress can’t be read, you see YOUR PROGRESS.',
    'While the check is still to do, one row shows CHECK · Understanding check. Once passed, it folds into a ✓ CREDITED line (✓ DONE when you’re not signed in); REVIEW ▾ opens it.',
    'The line under the title says what’s left and whether your work is saved.',
  ],
  control: [
    'Tap ‹ BACK TO THE LAB, or the check’s row, to return to the lab exactly as you left it.',
    'PRACTICE AGAIN FROM THE START also takes you back to the lab; it clears nothing.',
    'DONE · BACK TO LABS leaves the lab.',
  ],
  changes: [
    'The check counts once every answer is right.',
    'If you’re signed out, the line under the title says whether you can still save your progress by signing in.',
  ],
  teaches: [
    'Extra width disappears in mono, so whatever you widen, check how it sounds folded to mono.',
    'Mono bass stays solid on most systems, and CORRELATION warns you when a mix could lose sound in mono.',
  ],
  tryThis: [
    'If the check is still listed, tap its row to go back to CHECK. Answer all four, then FINISH · SEE WHAT’S LEFT › shows LAB COMPLETE.',
    'Once it’s passed, tap ‹ BACK TO THE LAB. On EXPLORE, set WIDTH to 200% and turn MONO CHECK on again, and listen to what happens to the width.',
  ],
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function stereoScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? STEREO_SCREEN_GUIDES[mode] : undefined;
}
