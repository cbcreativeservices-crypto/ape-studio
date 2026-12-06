/**
 * compBurstGr — THE SOUND EVENT of the Compression lab and the lab's model of
 * what the compressor does to it (owner 2026-12-03: "the waveform traveling by
 * should have a real ADSR shape to it and not a square on/sustain/off block
 * moving across the screen"; picked "Real ADSR, true GR").
 *
 * THE SOUND EVENT is one 1 kHz note with a real ADSR shape, built like a
 * struck or plucked note, a TRANSIENT and then a BODY:
 *   - the LOUD START (the transient): it jumps to its peak (−20 dBFS) in
 *     10 ms, stays there 15 ms, and drops 8 dB in the next 15 ms,
 *   - the HELD PART (the body): 460 ms at −28 dBFS,
 *   - a FADE: over 300 ms it dies away.
 * 800 ms in all, one every 3 s. FxLabScreen plays it by writing the tone's
 * level in small steps (compNoteSchedule; the engine fades a start in over
 * 10 ms and glides each level write over 15 ms, Generator.hpp), so the sound
 * has this shape too.
 *
 * WHY A SHORT TRANSIENT (owner 2026-12-03: "the compressor is shown turning on
 * at the beginning of the waveform but it should be triggering on only once
 * the threshold is surpassed"; "attack time BEGINS then, once the threshold is
 * passed"; "that way the 25 ms PUNCH setting shows the transient pass above
 * and then compress the signal after it .... that compression technique.
 * Review all compressor common techniques so you remember what we are doing
 * and displaying"). The first ADSR note took 235 ms over its loud part, so
 * every ATTACK squashed it and none showed a technique. Now the loud start is
 * over in 40 ms and the body stays 12 dB over THRESH −40 dB:
 *   - ATTACK 0.5 ms FAST catches the transient (peak control: the hit is
 *     dulled, OUT is nearly flat);
 *   - ATTACK 50 ms PUNCH (25 ms until owner 2026-12-05) lets the transient through and turns the body down
 *     after it (punch);
 *   - THRESH between the two levels turns only the transient down;
 *   - a slow RELEASE keeps the GR down into the fade.
 * WHY SO SHORT (owner 2026-12-03, on a loud start of 70 ms and 10 dB: "i do
 * not see much difference between ATTACK 25 ms and 100 ms with 30 ms release
 * ... im not seeing 100 ms (4x longer) look any different than 25 ms attack").
 * A long, tall loud start charges the GR up before the held part begins: at
 * 100 ms the GR was already at 5.8 of its 7.5 dB there, so only a shoulder
 * was left to see. With 40 ms and 8 dB the GR at 100 ms is under half way
 * when the held part begins and takes about 0.2 s to settle (about 0.05 s at
 * 25 ms): the slow ATTACK is seen as a long slope on the GR graph, and as a
 * held part that comes out loud and sinks.
 * The techniques table is in docs/walkthrough/CALLOUT_RULEBOOK.md (rule 59).
 * FULL GR is what THRESH and RATIO call for at the loudest moment.
 *
 * Also the MODEL value of the GR meter beside the display (owner 2026-12-03:
 * "Vertical GR meter on far right does not show anything"): with nothing
 * measured it shows GR PEAK, the same number as on the drawing (fxAnim
 * compBurstGrProfile, kept in lockstep and checked by test).
 *
 * Pure (no React, no Skia), like compSineGr.ts.
 */
/** The note's shape (ms) and its levels (dBFS). */
/** The rise (the engine's 10 ms fade-in) and 15 ms at the peak. */
export const COMP_NOTE_ATTACK_MS = 25;
export const COMP_NOTE_DECAY_MS = 15;
export const COMP_NOTE_HOLD_MS = 460;
export const COMP_NOTE_FADE_MS = 300;
export const COMP_NOTE_MS = COMP_NOTE_ATTACK_MS + COMP_NOTE_DECAY_MS + COMP_NOTE_HOLD_MS + COMP_NOTE_FADE_MS;
export const COMP_NOTE_PEAK_DB = -20;
export const COMP_NOTE_HELD_DB = -28;
/** One level write every 15 ms: the engine reaches each new level in 15 ms
 *  (Generator.hpp kGainRampSec), in a straight line in amplitude. */
export const COMP_NOTE_STEP_MS = 15;
/** The engine fades every start in over 10 ms (Generator.hpp env_). */
export const COMP_NOTE_ENGINE_FADE_MS = 10;
/** The tone STARTS at its peak: the engine's own 10 ms fade-in is the rise.
 *  Then each 15 ms step moves the level: the drop is ONE step (8 dB, to the
 *  held part), the fade goes down 1.7 dB a step and ends
 *  at −62 dBFS, under the display's −60 dB floor, so the tone is switched off
 *  unheard. (A rise step is kept for a note that climbs in steps; this one
 *  has none.) */
export const COMP_NOTE_START_DB = COMP_NOTE_PEAK_DB;
export const COMP_NOTE_RISE_STEP_DB = 0;
export const COMP_NOTE_DROP_STEP_DB = (COMP_NOTE_HELD_DB - COMP_NOTE_PEAK_DB) / (COMP_NOTE_DECAY_MS / COMP_NOTE_STEP_MS);
export const COMP_NOTE_FADE_STEP_DB = -1.7;
/** ONE CYCLE OF THE SOUND EVENT (owner 2026-12-05: "the note should start at
 *  screen left, then repeat again as it crosses the compressor bar"): the
 *  note plays DRY as it starts at IN's left edge, then again, through the
 *  compressor, COMP_DRY_LEAD_MS later, as the drawn note crosses into COMP.
 *  It then crosses OUT (2.2 s wide) in real time.
 *  ONE STEADY SPEED (owner 2026-12-05: "make sure the line never speeds up or
 *  slows down and is consitent speed across screen"): the whole display is one
 *  time line, so the white NOW line crosses IN, COMP and OUT at OUT's own
 *  speed and the next note starts as it reaches the right edge. The lead is
 *  the time it takes from IN's left edge to OUT's (the COMP bar is placed for
 *  it, compBurstStageX), and the cycle is the lead plus OUT's span:
 *  1.8 + 2.2 = 4.0 s. */
export const COMP_DRY_LEAD_MS = 1800;
export const COMP_OUT_SPAN_MS = 2200;
export const COMP_CYCLE_MS = COMP_DRY_LEAD_MS + COMP_OUT_SPAN_MS;
const BURST_PERIOD_MS = COMP_CYCLE_MS;
const PEAK = Math.pow(10, COMP_NOTE_PEAK_DB / 20);
const DROP_AT = COMP_NOTE_ATTACK_MS;
const HOLD_AT = COMP_NOTE_ATTACK_MS + COMP_NOTE_DECAY_MS;
const FADE_AT = HOLD_AT + COMP_NOTE_HOLD_MS;

const cache = new Map<string, number>();

const lin = (db: number) => Math.pow(10, db / 20);
/** A run of 15 ms steps starting at `fromDb`: the amplitude `d` ms into it.
 *  Each step is a straight line in amplitude from one level to the next. */
function stepped(d: number, fromDb: number, stepDb: number): number {
  const k = Math.floor(d / COMP_NOTE_STEP_MS);
  const f = d / COMP_NOTE_STEP_MS - k;
  const a = lin(fromDb + k * stepDb);
  return a + (lin(fromDb + (k + 1) * stepDb) - a) * f;
}

/** THE NOTE'S AMPLITUDE (1 = full scale), u ms after it starts; 0 outside it.
 *  Exactly what the engine renders from compNoteSchedule's writes. */
export function compNoteAmp(u: number): number {
  if (u < 0 || u >= COMP_NOTE_MS) return 0;
  if (u < COMP_NOTE_ENGINE_FADE_MS) return (u / COMP_NOTE_ENGINE_FADE_MS) * lin(COMP_NOTE_START_DB);
  if (u < DROP_AT) return stepped(u - COMP_NOTE_ENGINE_FADE_MS, COMP_NOTE_START_DB, COMP_NOTE_RISE_STEP_DB);
  if (u < HOLD_AT) return stepped(u - DROP_AT, COMP_NOTE_PEAK_DB, COMP_NOTE_DROP_STEP_DB);
  if (u < FADE_AT) return lin(COMP_NOTE_HELD_DB);
  return stepped(u - FADE_AT, COMP_NOTE_HELD_DB, COMP_NOTE_FADE_STEP_DB);
}
/** The same in dBFS (−200 where it is silent). */
export function compNoteLevelDb(u: number): number {
  const a = compNoteAmp(u);
  return a <= 0 ? -200 : 20 * Math.log10(a);
}

const env = compNoteAmp;

/** HOW THE SOUND GETS THE SHAPE (FxLabScreen's paced source): the level to
 *  start the tone at and the level writes that follow, each `[ms after the
 *  start, dB]`, all RELATIVE TO THE PEAK (0 = the lab's −20 dBFS); then the
 *  tone is switched off at `offMs`. Each write is the level the shape reaches
 *  15 ms after it. */
export function compNoteSchedule(): { startDb: number; steps: [number, number][]; offMs: number } {
  const steps: [number, number][] = [];
  const rel = (db: number) => Math.round((db - COMP_NOTE_PEAK_DB) * 100) / 100;
  // (no write where the level does not move: this note starts at its peak and stays there until the drop)
  for (let t = COMP_NOTE_ENGINE_FADE_MS, db = COMP_NOTE_START_DB; t < DROP_AT; t += COMP_NOTE_STEP_MS) if (COMP_NOTE_RISE_STEP_DB !== 0) steps.push([t, rel((db += COMP_NOTE_RISE_STEP_DB))]);
  for (let t = DROP_AT, db = COMP_NOTE_PEAK_DB; t < HOLD_AT; t += COMP_NOTE_STEP_MS) steps.push([t, rel((db += COMP_NOTE_DROP_STEP_DB))]);
  for (let t = FADE_AT, db = COMP_NOTE_HELD_DB; t < COMP_NOTE_MS; t += COMP_NOTE_STEP_MS) steps.push([t, rel((db += COMP_NOTE_FADE_STEP_DB))]);
  return { startDb: rel(COMP_NOTE_START_DB), steps, offMs: COMP_NOTE_MS };
}

function grDb(e: number, thrDb: number, ratio: number): number {
  const over = 20 * Math.log10(e + 1e-12) - thrDb;
  return over > 0 ? over * (1 - 1 / ratio) : 0;
}

/** The lab's GR model on the SOUND EVENT, per ms (fxAnim compBurstGrProfile,
 *  kept in lockstep and checked by test): the gain computer's GR smoothed in
 *  dB — ATTACK while it deepens, RELEASE while it climbs back. */
function profile(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number[] {
  const atk = attackMs > 0.1 ? attackMs : 0.1;
  const rel = releaseMs > 1 ? releaseMs : 1;
  const ratV = ratio > 1 ? ratio : 1;
  const aAtk = 1 - Math.exp(-1 / atk);
  const aRel = 1 - Math.exp(-1 / rel);
  const prof: number[] = [];
  let g = 0;
  for (let m = 0; m < BURST_PERIOD_MS; m++) {
    const lvl = env(m + 0.5);
    const target = lvl > 0 ? grDb(lvl, thrDb, ratV) : 0;
    g += (target > g ? aAtk : aRel) * (target - g);
    prof.push(g);
  }
  return prof;
}

/** GR PEAK (dB, ≥ 0) on the SOUND EVENT at these settings: the deepest the GR
 *  gets. A slow ATTACK does not reach FULL GR before the loud start is over. */
export function compBurstGrPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number {
  const key = `${thrDb}|${ratio}|${attackMs}|${releaseMs}`;
  const hit = cache.get(key);
  if (hit != null) return hit;
  const peak = Math.max(...profile(thrDb, ratio, attackMs, releaseMs));
  if (cache.size > 500) cache.clear();
  cache.set(key, peak);
  return peak;
}

/** THE LOUDEST LEVEL THAT COMES OUT (dBFS) on the SOUND EVENT: its level minus
 *  the GR at each ms, plus MAKEUP — what OUT draws. Rule 59: the processor
 *  test checks every control moves it the way a compressor does. */
export function compBurstOutPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number, makeupDb = 0): number {
  const prof = profile(thrDb, ratio, attackMs, releaseMs);
  let out = -200;
  for (let m = 0; m < COMP_NOTE_MS; m++) {
    const lvl = env(m + 0.5);
    if (lvl > 0) out = Math.max(out, 20 * Math.log10(lvl) - prof[m]);
  }
  return out + makeupDb;
}

/** The GR on the HELD PART, read just before the fade starts (dB, ≥ 0): what
 *  RELEASE changes inside the note. */
export function compBurstHeldGrDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number {
  return profile(thrDb, ratio, attackMs, releaseMs)[FADE_AT - 5];
}

/** How long after the note starts the GR is back under 0.5 dB (ms). */
export function compBurstGrBackMs(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number {
  const prof = profile(thrDb, ratio, attackMs, releaseMs);
  for (let m = prof.length - 1; m >= 0; m--) if (prof[m] > 0.5) return m + 1;
  return 0;
}

/** The GR the settings call for on the sound's loudest moment (the FULL GR line). */
export function compFullGrDb(thrDb: number, ratio: number): number {
  return grDb(PEAK, thrDb, ratio > 1 ? ratio : 1);
}

/** THE GR COLORS (owner 2026-12-03: "gain reduction coloring going below 0 dB
 *  does not make sense - in this case loud (0 dB) should be the same color as
 *  original highest peak"). A GR depth is coloured by the level the sound
 *  comes OUT at: 0 dB of GR is the source's own peak (−20 dBFS), so it takes
 *  the colour the wave's peak has on the display; each dB deeper is a dB
 *  quieter, so the colour cools toward blue. The wave box's dB scale
 *  (fxAnim COMP_FLOOR_DB / COMP_TOP_DB, pinned equal in the walk test). */
export const COMP_SCALE_FLOOR_DB = -60;
export const COMP_SCALE_TOP_DB = -8;
export const COMP_SOURCE_PEAK_DB = -20;
/** The level fraction (0 = the center line, 1 = the box edge) the sound comes
 *  out at with `grDb` of reduction. */
export function compGrLevelFrac(grDb: number): number {
  const f = (COMP_SOURCE_PEAK_DB - Math.max(0, grDb) - COMP_SCALE_FLOOR_DB) / (COMP_SCALE_TOP_DB - COMP_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}
