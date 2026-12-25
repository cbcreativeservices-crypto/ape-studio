/**
 * Limiter Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts, LabShell pattern =
 * chainScreenGuides.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + fxLabConfigs limiterConfig)
 * with three tabs, keyed by the shell's tab id:
 *   explore — the rack: the display (each SOUND EVENT goes IN, through LIMIT,
 *             and OUT; the GR graph under it; the GR meter beside it), the
 *             CEIL / RLS / GR readouts, the CEILING slider and the RLS /
 *             SOURCE keys, LAB NOTES;
 *   learn   — the guided lesson as one reading page;
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts LIMITER).
 * Rewritten 2026-12-04 with the lab's new display and step-by-step guide
 * (walks/limiterWalk.ts).
 *
 * Every name is the on-screen name (fxLabConfigs limiterConfig, FxLabScreen,
 * fxAnim LimitFlow, fxViz). Every GR PEAK number in EXPLORE's TRY THIS comes
 * from the lab's own model, limiterEventGr.ts (ONE model for the GR graph, the
 * GR meter, GR PEAK and the sound drawn on OUT; it is the engine's own law,
 * Effects.hpp DynamicsEffect LimiterMode: a peak sensor whose attack is forced
 * to 0.1 ms, GR = sensor − ceiling), re-run in the test. On the SOUND EVENT
 * (1 kHz, 0.8 s: a loud start peaking at −20 dBFS, a held part at −32 dBFS):
 *   CEILING −25 (the start) → GR PEAK 5.0; −45 → 25.0, the whole note out at
 *   −45 dBFS; −20 and above → 0.0;
 *   CLICK 120, CEILING −45: RLS 30 ms → GR back at 0.0 between clicks;
 *     RLS 500 ms → never back to 0 dB before the next click (low ~16 dB).
 * LEARN and CHECK work the GR sum on the steady tone, where measured and MODEL
 * agree: SINE 440, CEILING −35 → 14.9–15.0 "about 15"; −30 → "about 10".
 * No lookahead: on the CLICK the first moments outrun the 0.1 ms sensor, so
 * OUTPUT SAMPLE peaks pass the ceiling by ~2–5 dB (sine +0.05 dB). The guide
 * says so, and the display draws it.
 * Change a label, a default or the source level → update this file;
 * test/screenGuide_limiter_20261031.test.ts pins names + numbers.
 *
 * STEPPED: each section fits SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers. */
export type LimiterScreenId = 'explore' | 'learn' | 'check';

export const LIMITER_SCREEN_GUIDES: Record<LimiterScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'How a limiter turns down sound that goes over the ceiling and lets through sound under it, and how RLS sets how fast it lets go after a peak.',
      // LIM-02 (the Compression pointer; owner 2026-11-15, D62) stays.
      start: 'Drag the CEILING slider down to −45 dB, then up to −15 dB, and watch how much of each sound event is turned down on OUT. Then tap ▶ to hear it. New to this? Do Compression first.',
    },
    seeing: [
      'Sound goes IN, through LIMIT, and OUT. The loud start of each note is over the dashed CEILING line, so it is turned down to the line; the held part under it gets through untouched.',
      'The GR graph (0 to −30 dB) shows how much the sound is turned down: 0 dB means not at all. It dips at each peak and climbs back.',
      'GR is gain reduction; with the sound stopped it shows MODEL. The SOUND EVENT is a model of one note.',
    ],
    control: [
      'Tap ▶ in the header or the display to play the SOURCE through the limiter; ■ stops it. The CEILING slider goes from −45 to −15 dB.',
      'RLS (release): 30, 120 or 500 ms. SOURCE: SOUND EVENT 1 kHz, CLICK 120, SINE 440 Hz or PINK NOISE. GR PEAK, on the GR graph, shows the most a sound event is turned down.',
      'With CLICK chosen, close the SOURCE row with ✕ and drag the slider to set the click’s tempo, 60 to 240 BPM; a slower tempo slows the picture too, so it keeps step with what you hear.',
      'Long-press a key or readout for its lesson. LAB NOTES below has the intro, GAIN REDUCTION meter, DESIGNED RESPONSE curve, THE AUDIO PATH (with a note on true peak), two CHECK YOURSELF questions and the GUIDED LESSON.',
    ],
    changes: [
      'Sound over the ceiling is turned down to it almost at once. Sound under it is left alone once GR is back at 0 dB. A sharp click can get a few dB past: this limiter can’t look ahead.',
      'GR is how far a peak is over the ceiling: steady on a steady tone; on a sound event it dips at the loud start, then climbs back.',
      'RLS sets how fast GR goes back to 0 dB. At 500 ms, the sound after each peak is still turned down.',
    ],
    teaches: [
      'A limiter is a compressor with a very high ratio. Its ceiling holds the output down.',
      'It usually sits last in a chain, as the safety net. A GR of 0 is fine: nothing went over.',
      'Without lookahead, a sharp click can get a few dB over the ceiling, and peaks between samples can go over too.',
      'GR is subtraction: input peak minus ceiling.',
    ],
    tryThis: [
      'On SOUND EVENT 1 kHz at RLS 30 ms, set CEILING to −25 dB: GR PEAK reads 5.0 dB, because the loud start (−20 dBFS) is 5 dB over. At −45 dB it reads 25.0 dB, and the whole note comes out at one height.',
      'Drag CEILING up to −15 dB: GR PEAK reads 0.0 dB. The whole note is under the ceiling and gets through untouched.',
      'Set SOURCE to CLICK 120 and CEILING to −45 dB. RLS 30 ms: the GR graph dips at each click and is back at 0 dB before the next. RLS 500 ms: it never gets back to 0 dB between clicks.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The vocabulary of limiting (ceiling, drive, release, lookahead, true peak) and why a master’s ceiling sits near −1 dBTP while this lab’s ceilings sit far lower.',
      start: 'Open CONTROLS and read the CEILING and RLS entries. Then switch to EXPLORE and play SINE 440 Hz at CEILING −35 dB to check the GR number the lesson works out.',
    },
    seeing: [
      'This is the lab’s guided lesson as one page to read. Nothing on it moves, but ▶ in the header still plays or stops the sound.',
      'It starts with what a limiter is. Then CONTROLS: CEILING, RLS and GR, all on EXPLORE. The last row, On real limiters (for later), sums up Drive, Lookahead, true peak and the rest.',
      'It ends with COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT.',
    ],
    control: [
      'Scroll to read. The tabs under the title switch between LEARN, EXPLORE (the live limiter) and CHECK (four questions).',
      'On EXPLORE, long-press any key or readout to open just its entry. ⓘ GUIDED LESSON at the end of LAB NOTES opens this whole lesson.',
    ],
    changes: [
      'After reading, try EXPLORE: CEILING is a slider there, and RLS is a key.',
      'The lesson’s ceiling figures (around −1 dBTP) are for a finished master; this lab’s ceilings sit far lower because its sources peak at −20 dBFS.',
      'FORMULA / CONCEPT: a limiter is a compressor with the ratio taken toward ∞ (infinity). It keeps every peak under the ceiling only if it sees peaks coming early (lookahead). This lab has none.',
    ],
    teaches: [
      'The words of limiting: ceiling, drive, release, lookahead, true peak, inter-sample peaks.',
      'Why pushing a limiter for loudness flattens the punch of each hit.',
      'Why a final master leaves a margin under 0 dBFS: the real wave between samples can peak higher than the samples.',
    ],
    tryThis: [
      'Do the math: a source that peaks at −20 dBFS is 15 dB over a −35 dB ceiling, so it is turned down 15 dB. On EXPLORE, play SINE 440 Hz at CEILING −35 dB: GR reads about 15 dB.',
      'Open COMMON MISTAKES and read the line on release, then on EXPLORE play CLICK 120 at CEILING −45 dB and compare RLS 30 ms with 500 ms on the GR graph.',
    ],
  },

  // ── CHECK — the understanding check ───────────────────────────────────────
  check: {
    intro: {
      learning: 'A review of limiting: the ceiling rule, working out GR, where a limiter belongs in a chain, and why masters leave a margin below 0 dBFS.',
      start: 'Read each question and tap an answer. If one stumps you, switch to EXPLORE or LEARN to look it up, then come back.',
    },
    seeing: [
      'CHECK YOUR UNDERSTANDING: four questions on this lab — the ceiling rule, working out GR, where a limiter goes in a chain, and true peak.',
      'A ✓ replaces a question’s number once it is right. The line under the title says how many you still need to get right.',
    ],
    control: [
      'Tap an answer. Right: it turns green and CORRECT explains why. Wrong: NOT QUITE — TRY ANOTHER says what to look at again; a second wrong pick also shows the explanation.',
      'Nothing is scored. Use the tabs to switch to LEARN or EXPLORE at any time to look something up.',
    ],
    changes: [
      'A first wrong pick gets a pointer, not the answer, so you still work it out.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows what is left in this lab.',
      'Get all four right and the check is passed. A pass is kept: you never need to take the check twice.',
    ],
    teaches: [
      'What a ceiling promises about the output, and how GR follows from the input peak and the ceiling.',
      'Where a limiter belongs in a chain, and why a final master is not limited right up to 0 dBFS.',
    ],
    tryThis: [
      'Unsure how to work out GR? On EXPLORE, play SINE 440 Hz at CEILING −30 dB: GR reads about 10 dB, as the tone peaks at −20 dBFS. Work the question’s numbers the same way.',
      'Unsure about true peak? On LEARN, open COMMON MISTAKES and read the line on 0 dBFS: it explains what the real wave does between samples.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function limiterScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? LIMITER_SCREEN_GUIDES[mode] : undefined;
}
