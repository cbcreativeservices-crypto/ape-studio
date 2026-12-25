/**
 * Gate / Expander Lab — "explain this screen" content (Screen Guide rollout,
 * 2026-10-31; standard = wave/waveScreenGuides.ts, LabShell pattern =
 * chainScreenGuides.ts). Rewritten 2026-12-04 with the lab's new display and
 * step-by-step guide (walks/gateWalk.ts).
 *
 * The lab is ONE LabShell screen (FxLabScreen + fxLabConfigs gateConfig) with
 * three tabs, keyed by the shell's tab id:
 *   explore — the rack: the display (each SOUND EVENT goes IN, through GATE,
 *             and OUT; the GR graph under it; the GR meter beside it), the
 *             THRESH / RANGE / GR readouts, the THRESH slider and the RANGE /
 *             HOLD / RLS / SOURCE keys, LAB NOTES;
 *   learn   — the guided lesson as one reading page;
 *   check   — CHECK YOUR UNDERSTANDING (understandingChecks.ts GATE).
 *
 * Every name is the on-screen name (fxLabConfigs gateConfig, FxLabScreen,
 * fxAnim GateFlow, fxViz). Every number in TRY THIS comes from the lab's own
 * model, gateEventGr.ts (ONE model for the GR graph, the GR meter, GR PEAK and
 * the sound drawn on OUT), re-run in test/screenGuide_gate_20261031.test.ts.
 * On the SOUND EVENT (1 kHz, 1.3 s: a note peaking at −20 dBFS and held at
 * −28 dBFS, then a quiet part at −45 dBFS), with HOLD 0 ms and RLS 100 ms
 * unless said:
 *   THRESH −35 (the start): the note opens the gate, the quiet part does not;
 *     GR PEAK = the RANGE amount: 20.0 / 40.0 / 70.0;
 *   THRESH −50: the quiet part is over THRESH too: GR PEAK 0.0;
 *   THRESH −20: nothing is over THRESH (the peak is exactly −20 dBFS): the
 *     gate never opens, GR PEAK = the RANGE amount;
 *   RLS 500 ms (THRESH −35, RANGE −40): GR PEAK 32.5 (not fully closed when
 *     the event ends); RLS 20 ms: within 1 dB of closed 73 ms after the close
 *     starts;
 *   PINK NOISE (the drawing's noise), THRESH −30, RLS 20 ms, RANGE −40:
 *     HOLD 0 → the gate closes and re-opens 87 times in 3 s (chatter);
 *     HOLD 300 → never closes (HOLD 100 still closes about once in 20 s).
 * GR PEAK and the GR graph are the MODEL (they show with the sound off). With
 * sound on a phone, the GR readout and the GR meter are measured from the
 * engine, whose close starts later at a slow RLS (must-do E5): no line here
 * quotes a measured number.
 * Change a label, a default or the sound event → update this file;
 * test/screenGuide_gate_20261031.test.ts pins names + numbers.
 *
 * STEPPED: each section fits SCREEN_GUIDE_BUDGET (types.ts).
 * Copy rules: plain language, short sentences; KNOWLEDGE, never skills; no
 * gear brand names; no "N of total"; "suggest" never "recommend"; no build
 * notes in learner text.
 */
import type { ScreenGuide } from '../../features/lab/screenGuide/types';

/** The LabShell tabs this lab offers. */
export type GateScreenId = 'explore' | 'learn' | 'check';

export const GATE_SCREEN_GUIDES: Record<GateScreenId, ScreenGuide> = {
  // ── EXPLORE — the rack ────────────────────────────────────────────────────
  explore: {
    intro: {
      learning: 'How a gate lets through sound over the threshold and turns down sound under it, and how RANGE, HOLD and RLS set how far, when and how fast it closes.',
      start: 'Drag THRESH up to −20 dB, then down to −50 dB, and watch how much of each sound event gets through on OUT. Then tap ▶ to hear SOUND EVENT 1 kHz go through the gate.',
    },
    seeing: [
      'Sound goes IN, through GATE, and OUT. A note opens the gate and gets through; the quiet part after it is turned down, shown smaller. The dashed line is THRESH.',
      'The GR graph (0 to −70 dB) shows how much the gate turns the sound down: 0 dB is open. Between sound events it rests at the RANGE amount: closed.',
      'GR = gain reduction (MODEL if stopped). The picture is a model. SOUND EVENT: a note, then a quiet part.',
    ],
    control: [
      'Tap ▶ in the header or the display to play the SOURCE through the gate; ■ stops it. The THRESH slider goes from −50 to −20 dB.',
      'RANGE: −20 dB GENTLE, −40 dB or −70 dB SILENCE. HOLD: 0, 100 or 300 ms. RLS (release): 20 ms FAST, 100 ms or 500 ms.',
      'SOURCE: SOUND EVENT 1 kHz, CLICK 90 or PINK NOISE. GR PEAK, on the GR graph, shows the most a sound event is turned down.',
      'Long-press any key or readout for its lesson entry. Below, LAB NOTES holds the GATE ATTENUATION meter (= GR), the DESIGNED RESPONSE curve, THE AUDIO PATH, two CHECK YOURSELF questions and the GUIDED LESSON.',
    ],
    changes: [
      'Sound over the threshold opens the gate (GR 0 dB); sound under it is turned down by the RANGE amount (−40 dB = 40 dB quieter).',
      'HOLD keeps the gate open for a set time after the sound falls under THRESH; RLS sets how fast it then closes.',
      'At THRESH −35 dB, where it starts, the note opens the gate and the quiet part does not. At −50 dB both do; at −20 dB nothing does.',
    ],
    teaches: [
      'A gate works on the other side of the threshold from a compressor: quiet sound is turned down; loud sound is let through.',
      'Range sets how far the gate closes; hold and release set when and how fast. A fast release with no hold, on a level that moves around the threshold, makes the gate flicker: chatter.',
      'In real work, a gate turns down what lies between the notes or hits: bleed, hum or room noise.',
    ],
    tryThis: [
      'On SOUND EVENT 1 kHz with THRESH −35 dB, HOLD 0 ms and RLS 100 ms, try RANGE at −20, −40 and −70 dB: GR PEAK reads 20.0, 40.0, then 70.0 dB, and the quiet part on OUT gets quieter, shown smaller.',
      'With RANGE at −40 dB, drag THRESH down to −50 dB: GR PEAK falls to 0.0 dB, because the quiet part is now over THRESH too. Drag it up to −20 dB: nothing opens the gate, and GR PEAK reads 40.0 dB.',
      'With THRESH −35 dB, RANGE −40 dB and HOLD 0 ms, set RLS to 500 ms: GR PEAK reads 32.5 dB, because the gate is not fully closed when the sound event ends.',
    ],
  },

  // ── LEARN — the reading page ──────────────────────────────────────────────
  learn: {
    intro: {
      learning: 'The language of gating (threshold, range, hold, release, hysteresis, key filter, chatter) and why a partial range often sounds more natural than full silence.',
      start: 'Open CONTROLS and read the RLS entry. Then switch to EXPLORE, pick SOUND EVENT 1 kHz, and compare RLS 20 ms FAST with 500 ms on the GR graph.',
    },
    seeing: [
      'This is the Gate guided lesson as one page to read. Nothing on it moves, but ▶ in the header still plays the sound.',
      'It starts with what a gate is. Then CONTROLS: THRESH, Attack (fixed here), HOLD, RLS, RANGE and GR. The last row, On real gates (for later), sums up Hysteresis, Lookahead, sidechain and key filter.',
      'It ends with COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT.',
    ],
    control: [
      'Scroll to read. Use the tabs under the title to switch between LEARN, EXPLORE (the live gate) and CHECK (four questions).',
      'On EXPLORE, long-press any key or readout to open just its entry. ⓘ GUIDED LESSON at the end of LAB NOTES opens this whole lesson.',
    ],
    changes: [
      'Read this page, then try it on EXPLORE: THRESH, HOLD, RLS and RANGE each match a slider or key there.',
      'FORMULA / CONCEPT: below the threshold, the gate turns the sound down by up to the RANGE amount; above it, the gate is open at 0 dB.',
      'Two COMMON MISTAKES are a pair: a threshold set too high cuts off the fading ends of notes; one set too low lets bleed through. A third explains chatter.',
    ],
    teaches: [
      'The words of gating: threshold, range (floor), hold, release, hysteresis (separate open and close levels), key filter (a filter on what the gate listens to), chatter.',
      'Why a partial range often sounds more natural than full silence: bleed is turned down instead of vanishing.',
      'How hold stops chatter when the level moves around the threshold, and why a slower release only makes the gate close more gently.',
    ],
    tryThis: [
      'Read the COMMON MISTAKES line about a fast RLS. Then on EXPLORE set PINK NOISE, THRESH −30 dB and RLS 20 ms FAST: the GR graph jumps up and down at HOLD 0 ms and stays at 0 dB at HOLD 300 ms.',
      'Read the mistake on full silence. Then on EXPLORE (SOUND EVENT 1 kHz, THRESH −35 dB, HOLD 0 ms, RLS 100 ms) try RANGE at −70 dB SILENCE, then −20 dB GENTLE: GR PEAK reads 70.0 dB, then 20.0 dB.',
    ],
  },

  // ── CHECK — the understanding check ───────────────────────────────────────
  check: {
    intro: {
      learning: 'A review of the gate’s core ideas: which side of the threshold it works on, what a partial range does, what causes chatter, and what hold does.',
      start: 'Read the first question, on which side of the threshold a gate works, and tap an answer. If one stumps you, use the tabs to look it up on LEARN or try it on EXPLORE.',
    },
    seeing: [
      'This is CHECK YOUR UNDERSTANDING: four questions on gating — which side of the threshold a gate works on, a partial range, chatter, and hold.',
      'A ✓ replaces a question’s number once you get it right. The line under the title says how many questions you still need to get right.',
    ],
    control: [
      'Tap an answer. Right: it turns green and CORRECT explains why. Wrong: NOT QUITE — TRY ANOTHER says why that pick is not right; a second wrong pick also shows the explanation.',
      'Nothing is scored. Use the tabs to switch to LEARN or EXPLORE at any time to look up a gate setting.',
    ],
    changes: [
      'A first wrong pick gets a hint about why it is wrong, not the answer, so you can still work it out.',
      'Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen, which shows what is left in this lab.',
      'Get all four right and the check is passed. A pass is kept: you never need to take the check twice.',
    ],
    teaches: [
      'What a gate does to sound on each side of the threshold, and how RANGE changes what you hear when the gate closes.',
      'Where chatter comes from, and which control stops it on a note that fades across the threshold.',
    ],
    tryThis: [
      'Unsure about RANGE? On EXPLORE, set SOUND EVENT 1 kHz, THRESH −35 dB, RANGE −40 dB, HOLD 0 ms, RLS 100 ms: GR PEAK reads 40.0 dB. What does that mean for the quiet part on OUT?',
      'Unsure about HOLD? Open CONTROLS on LEARN and read the HOLD entry, or long-press the HOLD key on EXPLORE to open its lesson entry.',
    ],
  },
};

/** The guide for a LabShell tab — LabShell's per-tab `guide` function. */
export function gateScreenGuide(mode: string): ScreenGuide | undefined {
  return mode === 'explore' || mode === 'learn' || mode === 'check' ? GATE_SCREEN_GUIDES[mode] : undefined;
}
