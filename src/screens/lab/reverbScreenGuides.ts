/**
 * Reverb Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + fxLabConfigs reverbConfig)
 * with three tabs, so the guides are keyed by the shell's tab id:
 *   explore — the Rack Unit: the animated decay on the glass (fxAnim
 *             ReverbFlow: IN ▸ · the green REVERB stage · ▸ OUT as a
 *             triggered sweep in a dB view over a seconds ruler, its lines
 *             labeled 0 / −30 / −60 dB and the wash in the level colors
 *             since 2026-12-04; under it THE GAP, ENLARGED: the first 200 ms
 *             with PRE-DLY, REFLECTION 31 ms and GAP), the RT60 /
 *             PRE / MIX readouts, the RT60 fader and the PRE-DLY / DAMP /
 *             MIX / SOURCE keys, the header ▶, LAB NOTES;
 *   learn   — the reading page (the guided lesson in full, content.ts reverb);
 *   check   — the end-of-lab understanding check (understandingChecks REVERB,
 *             four questions; passing completes the lab).
 *
 * Every name is the on-screen name in fxLabConfigs.tsx (reverbConfig),
 * FxLabScreen.tsx, fxAnim.tsx (ReverbFlow), fxViz.tsx (DecayCurveGraph),
 * RackUnit / BezelReadouts and LabUnderstandingCheck. Every number in TRY
 * THIS is what the screen draws at that setting, worked out from the code
 * and re-run by test/screenGuide_reverb_20261031.test.ts (ReverbFlow's
 * revCol, the lab defaults PRE 20 ms · MIX 35% · DAMP NATURAL 5.5k, the
 * CLICK 60 source = a 5 ms 1 kHz ping once a second):
 *   - the OUT panel spans 90 dB, its floor 90 dB under the source peak; the
 *     wash starts PRE + 31 ms after the click (the shortest of the reverb's
 *     four loops, 1499 samples at 48 kHz) and falls at 60 ÷ RT60 dB/s plus
 *     what the in-loop damping takes from a 1 kHz ping on each ~45 ms trip
 *     (NATURAL 5.5k ≈ 3 dB/s, DARK 2k ≈ 21.5 dB/s);
 *   - RT60 0.40 s → the wash reaches the floor ≈ 0.5 s after the click;
 *     RT60 6.0 s → about 13 dB/s, still ~50 dB above the floor when the
 *     next click arrives (the tails pile up);
 *   - PRE-DLY 60 ms → the new wash jumps up 91 ms after the click (nearly one
 *     100 ms tick); 0 ms → 31 ms (earlier tails may still ring under it);
 *   - RT60 ≈ 1.5 s with DARK 2k → ~8 dB above the floor at the 1 s mark
 *     (NATURAL: ~24 dB); DESIGNED RESPONSE ignores damping (it draws RT60);
 *   - DESIGNED RESPONSE's marker: a dot on the dashed −60 line, its label
 *     "RT60 {fmt2sig(rt60)} s" (two decimals below 1 s, as the fader and bezel) on the time axis below it. The axis is a
 *     FIXED 7.5 s (fxViz DECAY_SPAN_S, D41 fix 2026-11-01; it used to stretch
 *     to 1.25 × RT60, which held the dot still above 0.48 s), so the dot
 *     slides with RT60: at PRE 20 ms it sits at x ≈ 42 of the 320-wide card
 *     at 0.40 s, ≈ 84 at 1.5 s and ≈ 256 at 6.0 s (the plot runs 26 → 312);
 *     the caption opens "No pre-delay: the wash starts with the dry hit…" at 0 ms.
 *   - OUT's previous sweep (the dimmer line) is drawn only where it is signal
 *     that has already happened: for ~0.5 s after each click the part past
 *     the 1 s mark is blank, then refills (D41 fix 2026-11-01).
 * Change a label, a default or a range → update this file; the test pins the
 * names and the numbers.
 *
 * STEPPED: each section must fit SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';
import { termWithShort } from '../../features/lab/plainTerms.ts';

/** The LabShell tabs this lab offers. */
export type ReverbScreenId = 'explore' | 'learn' | 'check';

export const REVERB_SCREEN_GUIDES: Record<ReverbScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'What reverb’s main controls do: RT60 sets how long the tail takes to fall 60 dB, PRE-DELAY sets when it starts, HF DAMPING darkens it, and MIX sets its level.',
      // Rooms a beginner knows (owner 2026-11-15: "build waves 1 thru 3", D62
      // item RV-04); the words for RT60 are the shared ones (plainTerms.ts).
      // RT60 opens at 1.5 s, the HALL (checker 2026-11-15): down first, then up.
      start: `Drag ${termWithShort('rt60')} down to a small room, then up toward a big hall, and watch the wash on OUT last longer. Then tap ▶ with SOURCE on CLICK 60 and drag RT60 again to hear the room grow.`,
    },
    seeing: [
      'The display is a dB VIEW (level in dB). Gray clicks go in at IN ▸ and through the green REVERB stage. ▸ OUT redraws at each click; its ruler counts seconds since the click.',
      'OUT shows the click, then the wash (reverb), colored by level, falling in a straight line. Lines mark 0, −30 and −60 dB. THE GAP, ENLARGED is the first 200 ms.',
      'DECAY TIME (RT60), PRE-DLY and MIX are your settings. The picture is a model.',
    ],
    control: [
      'Tap ▶ in the header, or tap the display, to play the source through the reverb; ■ stops it. Every control works while it plays.',
      'Drag the RT60 fader, 0.40 s to 6.0 s. Tap a key for its choices: PRE-DLY (PRE-DELAY: 0, 20, 60 ms), DAMP (HF DAMPING, high-frequency damping: DARK 2k, NATURAL 5.5k, BRIGHT 12k), MIX (35%, 70%, 100% WET).',
      'SOURCE picks CLICK (60 BPM: one click a second), SOUND EVENT 1 kHz or PINK NOISE. Long-press a key or readout for its lesson; the ⓘ after the readouts explains the display.',
      '▴ HIDE DISPLAY and ⤢ FULL SCREEN sit under the display. See LAB NOTES for DESIGNED RESPONSE (the decay line and its RT60 marker), THE AUDIO PATH, two CHECK YOURSELF questions and ⓘ GUIDED LESSON.',
    ],
    changes: [
      'RT60 is how long the wash takes to fall 60 dB. A longer RT60 means a gentler slope, so tails overlap.',
      'PRE-DELAY holds the wash back after the dry click, on top of the 31 ms the first reflection takes (shown as REFLECTION).',
      'HF DAMPING takes highs out of the wash, so they fade sooner than RT60 says: DARK sounds like a soft, curtained room, BRIGHT like a hard, bare one.',
      'At MIX 100% WET, only the wash is left.',
    ],
    teaches: [
      'RT60 is a time, not an amount. MIX sets how loud the reverb is, and PRE-DELAY sets when it starts.',
      'Pre-delay keeps a voice clear; damping makes the space sound like a soft, curtained room or a hard, bare one; mix sets how far back a source sits.',
      'In a real room, size and absorption set RT60, as in the Wave Physics labs; a reverb lets you set it directly.',
    ],
    tryThis: [
      'With SOURCE on CLICK 60, slide RT60 down to 0.40 s: on OUT the wash sinks to the bottom near the 0.5 s mark. At 6.0 s it falls only a little before the next click, and the tails pile up.',
      'Open PRE-DLY and pick 60 ms: in THE GAP, ENLARGED, GAP reads 91 ms (60 ms plus the reverb’s 31 ms) and the wash starts just before the 100 ms mark. At 0 ms, GAP reads 31 ms.',
      'Bring RT60 to about 1.5 s, open DAMP and pick DARK 2k: the wash nearly reaches the bottom within about 1 s. DESIGNED RESPONSE stays put, because it draws RT60 alone.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The ideas behind EXPLORE, in words: early reflections and the tail, what RT60 measures, why room size and decay time differ, and how Sabine’s formula ties RT60 to a room.',
      start: 'Read what reverb is first. Then find the Sabine formula under FORMULA / CONCEPT, and on EXPLORE slide RT60 to 3.0 s to see a 3-second decay drawn.',
    },
    seeing: [
      'The LEARN tab: this lab’s lesson as one page. Nothing on it moves; the header ▶ still plays or stops the sound.',
      'First, what reverb is: early reflections, then the tail. Then CONTROLS: the display, RT60 (decay time), PRE-DLY (PRE-DELAY), DAMP (HF DAMPING) and MIX.',
      'Then COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT: RT60, and the Sabine formula that links it to a room.',
    ],
    control: [
      'Scroll to read. The tabs under the title switch between LEARN, EXPLORE and CHECK; on EXPLORE you see and hear each idea on the live rack.',
      'On EXPLORE, ⓘ GUIDED LESSON at the end of LAB NOTES opens this same lesson as a sheet over the rack.',
      'On EXPLORE, long-press a key or a readout to open just its entry. Long-press a SOURCE choice for that test signal’s own note.',
    ],
    changes: [
      'This page is your reference for what EXPLORE shows.',
      'Each CONTROLS entry names a part of the EXPLORE screen and says what it does to the wash.',
      'Most COMMON MISTAKES pair a choice with its cost: too much reverb makes a sound hard to follow, no pre-delay glues the voice to the tail, and bass sent to the reverb makes it rumble.',
    ],
    teaches: [
      'What RT60, pre-delay, damping, mix, early reflections and the tail are.',
      'Why room size and decay time are separate ideas.',
      'How RT60 links to a real room through Sabine’s formula: more volume lengthens it, more absorption shortens it.',
      'Why reverb has two parts: early reflections first, then the denser tail.',
    ],
    tryThis: [
      'Open FORMULA / CONCEPT. Then on EXPLORE, slide RT60 to 3.0 s: in DESIGNED RESPONSE the dot sits where the slope meets the dashed −60 line, and its label on the time axis below reads RT60 3.0 s.',
      'Open COMMON MISTAKES and read the line on pre-delay. Then on EXPLORE, pick PRE-DLY 0 ms: the caption under DESIGNED RESPONSE now opens “No pre-delay: the wash starts right after the dry hit…”',
    ],
  },

  // ── CHECK — the understanding check ───────────────────────────────────────
  check: {
    intro: {
      learning: 'Review: what RT60 measures, and what PRE-DELAY, HF DAMPING and MIX each change in how a reverb sounds.',
      start: 'Read each card and tap the option you think is right. Not sure? Go to EXPLORE, try the controls the card offers with SOURCE on CLICK 60, then come back.',
    },
    seeing: [
      'This is CHECK YOUR UNDERSTANDING for the Reverb lab. Get every question right to complete the lab; a line under the intro tells you how many are still to get right.',
      'Four question cards: what RT60 means, a vocal lost in its reverb, HF DAMPING, and a source that sounds far away.',
      'The options come in a mixed order, so the first one isn’t always the answer.',
    ],
    control: [
      'Tap an option to answer. Scroll down to see every card.',
      'A wrong answer costs nothing: pick again right away.',
      'The tabs under the title go to EXPLORE or LEARN; cards already right stay right. If you leave the lab before every card is right, the check starts over.',
    ],
    changes: [
      'A right answer turns its card green with ✓, shows CORRECT and the reason, and stays right.',
      'A wrong one shows NOT QUITE — TRY ANOTHER and a hint; a second wrong pick adds the explanation.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows what is left in this lab.',
      'Get all four right and the check is passed: a green card says so.',
    ],
    teaches: [
      'Each question asks about an idea EXPLORE showed: what RT60, PRE-DELAY, HF DAMPING and MIX each change in the sound.',
      'Once you can tell them apart, you know which control fixes a reverb problem.',
      'The same ideas carry into mixing: placing a sound near or far.',
    ],
    tryThis: [
      'Before you start: two questions offer controls as answers. Try each of those controls on EXPLORE with SOURCE on CLICK 60, and watch the gray click and the wash on OUT.',
      'For the RT60 question, open FORMULA / CONCEPT on LEARN, then come back.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function reverbScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? REVERB_SCREEN_GUIDES[mode] : undefined;
}
