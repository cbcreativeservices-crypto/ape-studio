/**
 * gateEventGr — THE SOUND EVENT of the Gate lab and the lab's ONE model of
 * what the gate does to it (rulebook 59 and 63; owner 2026-12-03: "GR display
 * should alwasy follow attack-{hold if any}- release settings. This will be
 * the same for the gate, the limiter, etc...").
 *
 * WHY A SOUND EVENT (Compression, owner 2026-12-02 and 2026-12-03; builder
 * guide 5B.2: "if two settings give the same picture, the source is wrong").
 * The lab's CLICK lasts 5 ms and is followed by silence: a gate has nothing
 * quiet to turn down after it, so RANGE, HOLD and RLS showed nowhere but on a
 * live GR number, and the drawing had to invent a longer "drum hit" that was
 * never played. A gate needs a sound with a LOUD part to let through and a
 * QUIET part to turn down. So the SOUND EVENT here is one 1 kHz note, the
 * same note as the Compression lab's up to its held part, FOLLOWED BY A QUIET
 * PART (standing for the hum, room noise or bleed left after a note):
 *   - the LOUD START: it jumps to its peak (−20 dBFS) in 10 ms, stays there
 *     15 ms, and drops 8 dB in the next 15 ms;
 *   - the HELD PART: −28 dBFS, to 400 ms;
 *   - a FADE of 150 ms down to
 *   - the QUIET PART: −45 dBFS, from 550 ms to 1300 ms; then it stops.
 * 1.3 s in all, one every 3 s. FxLabScreen plays it by writing the tone's
 * level in 15 ms steps (gateEventSchedule; Generator.hpp fades a start in
 * over 10 ms and glides each level write over 15 ms), so the sound has this
 * shape too.
 *
 * THE LEVELS ARE CHOSEN FOR THE THRESH SLIDER (−50 to −20 dB, whole dB):
 *   −50 to −46  under the quiet part: the gate stays open, the quiet part
 *               gets through (THRESH too low);
 *   −45 to −29  between the quiet part and the note: the note passes, the
 *               quiet part is turned down (the opening −35 dB sits here);
 *   −28 to −21  over the held part: only the loud start opens the gate, so
 *               the held part is turned down too (THRESH too high);
 *   −20         over the whole sound: the gate never opens.
 * (A sound must go OVER THRESH to open the gate; a part exactly at THRESH
 * does not.)
 *
 * THE LAB'S MODEL (one model for the GR graph, the GR meter, the GR readout
 * and the sound drawn on OUT):
 *   - at rest the gate is CLOSED: the GR is the RANGE amount (40 dB at
 *     RANGE −40 dB);
 *   - THE TRIGGER: when the level goes over THRESH the gate OPENS, the GR
 *     going to 0 dB at the ATTACK speed. This lab has no ATTACK control: it
 *     is fixed at 1 ms (gateConfig `fixed`), so the gate is open about 3 ms
 *     after the crossing;
 *   - while the level stays over THRESH the gate stays open: GR 0 dB, the
 *     sound untouched;
 *   - when the level falls under THRESH the gate waits for the HOLD time,
 *     still open;
 *   - then it CLOSES: the GR deepens toward the RANGE amount at the RLS
 *     (RELEASE) speed, smoothed in dB (one time constant: about 63% of the
 *     way after one RLS time, 95% after three);
 *   - a new crossing during HOLD or during the close re-opens it at once.
 * The GR never moves faster than ATTACK while opening or RLS while closing,
 * and never moves at all during HOLD (pinned in test/walkthroughGate).
 *
 * THE PHONE'S ENGINE TODAY (Effects.hpp DynamicsEffect, gate mode) differs in
 * two ways: its level sensor falls at the RLS speed (so a slow RLS also
 * delays the START of the close), and it smooths the gain, not the GR in dB.
 * The live GR number on a phone can therefore read differently from this
 * model at RLS 500 ms. The native change is on the build queue (must-do E5,
 * with the compressor's).
 *
 * Pure (no React, no Skia), like compBurstGr.ts. The functions the drawing
 * calls every frame are worklets (as chorusScope.ts); in node the directive
 * is an inert string, so the tests run the very same code.
 */

/** The event's shape (ms after it starts) and its levels (dBFS). */
export const GATE_EVENT_PEAK_DB = -20;
export const GATE_EVENT_HELD_DB = -28;
export const GATE_EVENT_QUIET_DB = -45;
/** The engine fades every start in over 10 ms (Generator.hpp env_). */
export const GATE_EVENT_RISE_MS = 10;
/** One level write every 15 ms (Generator.hpp kGainRampSec): each new level
 *  is reached in 15 ms, in a straight line in amplitude. */
export const GATE_EVENT_STEP_MS = 15;
export const GATE_EVENT_DROP_AT = 25;
export const GATE_EVENT_HELD_AT = 40;
export const GATE_EVENT_FADE_AT = 400;
/** The fade: ten 15 ms steps of −1.7 dB, from the held part to the quiet part. */
export const GATE_EVENT_FADE_STEP_DB = -1.7;
export const GATE_EVENT_QUIET_AT = 550;
export const GATE_EVENT_MS = 1300;
/** One sound event every 3 s (owner 2026-12-02, Compression: "1 every 3 s"). */
export const GATE_EVENT_PERIOD_MS = 3000;
/** The gate's ATTACK: fixed, this lab has no control for it (gateConfig `fixed`). */
export const GATE_ATTACK_MS = 1;
/** The deepest RANGE the keys offer: the GR graph and the GR meter read 0 to −70 dB. */
export const GATE_GR_MAX_DB = 70;

/** THE WAVE BOX IS DRAWN IN dB (rule 50, as the Compression lab's): the
 *  center line is −90 dBFS and the box edge 0 dBFS (full scale). So the quiet
 *  part (−45 dBFS) stands half way up, clear of the line; turned down 20 dB it
 *  is still seen, smaller; turned down 40 dB it is a sliver; at 70 dB it is
 *  gone. With the Compression lab's −60 dB floor every RANGE looked the same
 *  on OUT (nothing left). */
export const GATE_SCALE_FLOOR_DB = -90;
export const GATE_SCALE_TOP_DB = 0;

/** A level's height in the wave box: 0 = the center line, 1 = the box edge. */
export function gateLevelFrac(lin: number): number {
  'worklet';
  if (lin <= 0) return 0;
  const f = (20 * Math.log10(lin) - GATE_SCALE_FLOOR_DB) / (GATE_SCALE_TOP_DB - GATE_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}

/** THE GR COLORS (rule 53): a GR depth takes the color of the level the
 *  sound's peak leaves at. 0 dB of GR is the note's own peak color; each dB
 *  deeper is a dB quieter, so the color cools toward blue. */
export function gateGrLevelFrac(grDb: number): number {
  const f = (GATE_EVENT_PEAK_DB - Math.max(0, grDb) - GATE_SCALE_FLOOR_DB) / (GATE_SCALE_TOP_DB - GATE_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}

/** A run of 15 ms level steps from `fromDb`: the amplitude `d` ms into it. */
function gateStepped(d: number, fromDb: number, stepDb: number): number {
  'worklet';
  const k = Math.floor(d / GATE_EVENT_STEP_MS);
  const f = d / GATE_EVENT_STEP_MS - k;
  const a = Math.pow(10, (fromDb + k * stepDb) / 20);
  return a + (Math.pow(10, (fromDb + (k + 1) * stepDb) / 20) - a) * f;
}

/** THE SOUND EVENT'S AMPLITUDE (1 = full scale), u ms after it starts; 0
 *  outside it. Exactly what the engine renders from gateEventSchedule's writes. */
export function gateEventAmp(u: number): number {
  'worklet';
  if (u < 0 || u >= GATE_EVENT_MS) return 0;
  const peak = Math.pow(10, GATE_EVENT_PEAK_DB / 20);
  if (u < GATE_EVENT_RISE_MS) return (u / GATE_EVENT_RISE_MS) * peak;
  if (u < GATE_EVENT_DROP_AT) return peak;
  if (u < GATE_EVENT_HELD_AT) return gateStepped(u - GATE_EVENT_DROP_AT, GATE_EVENT_PEAK_DB, GATE_EVENT_HELD_DB - GATE_EVENT_PEAK_DB);
  if (u < GATE_EVENT_FADE_AT) return Math.pow(10, GATE_EVENT_HELD_DB / 20);
  if (u < GATE_EVENT_QUIET_AT) return gateStepped(u - GATE_EVENT_FADE_AT, GATE_EVENT_HELD_DB, GATE_EVENT_FADE_STEP_DB);
  return Math.pow(10, GATE_EVENT_QUIET_DB / 20);
}
/** The same in dBFS (−200 where it is silent). */
export function gateEventLevelDb(u: number): number {
  const a = gateEventAmp(u);
  return a <= 0 ? -200 : 20 * Math.log10(a);
}

/** HOW THE SOUND GETS THE SHAPE (FxLabScreen's paced source): the level to
 *  start the tone at and the level writes that follow, each `[ms after the
 *  start, dB]`, all RELATIVE TO THE PEAK (0 = the lab's −20 dBFS); the tone is
 *  switched off at `offMs`. Each write is the level the shape reaches 15 ms
 *  after it. */
export function gateEventSchedule(): { startDb: number; steps: [number, number][]; offMs: number } {
  const steps: [number, number][] = [];
  const rel = (db: number) => Math.round((db - GATE_EVENT_PEAK_DB) * 100) / 100;
  steps.push([GATE_EVENT_DROP_AT, rel(GATE_EVENT_HELD_DB)]);
  for (let t = GATE_EVENT_FADE_AT, db = GATE_EVENT_HELD_DB; t < GATE_EVENT_QUIET_AT; t += GATE_EVENT_STEP_MS) steps.push([t, rel((db += GATE_EVENT_FADE_STEP_DB))]);
  return { startDb: 0, steps, offMs: GATE_EVENT_MS };
}

/** THE GATE ON THE SOUND EVENT: the GR (dB, 0 = open, the RANGE amount =
 *  closed) in each ms of one period (3 s unless `periodMs` says otherwise),
 *  once the train of events has settled (two periods are run; the second is
 *  kept). The model in the header, written out.
 *
 *  `periodMs`: the drawing's travelling picture crosses the display once per
 *  3 s of the clock, but OUT is 2.2 s of the sound wide, so on the picture
 *  the next event follows about 5 s of drawn time behind (fxAnim GateFlow
 *  passes that); the gate's close then runs on smoothly through the wrap. The
 *  numbers the words quote all use the real 3 s. */
export function gateEventGrProfile(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, periodMs?: number): number[] {
  'worklet';
  // No default parameter: a worklet's default must not name a module constant.
  const P = Math.max(GATE_EVENT_MS + 1, Math.round(periodMs == null ? GATE_EVENT_PERIOD_MS : periodMs));
  const R = Math.abs(rangeDb);
  const thrLin = Math.pow(10, thrDb / 20);
  const aAtk = 1 - Math.exp(-1 / GATE_ATTACK_MS);
  const aRel = 1 - Math.exp(-1 / (rlsMs > 1 ? rlsMs : 1));
  const prof: number[] = [];
  let g = R;
  let holdLeft = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let m = 0; m < P; m++) {
      if (m < GATE_EVENT_MS && gateEventAmp(m + 0.5) > thrLin) {
        holdLeft = holdMs;
        g += aAtk * (0 - g); // open, at the ATTACK speed
      } else if (holdLeft > 0) {
        holdLeft -= 1; // HOLD: stay as open as it is
      } else {
        g += aRel * (R - g); // close, at the RLS speed
      }
      if (pass === 1) prof.push(g);
    }
  }
  return prof;
}

/** The GR the profile gives `b` ms after the event starts. The train
 *  repeats: before the event (b < 0) is the end of the period before it. */
export function gateGrAt(prof: number[], b: number): number {
  'worklet';
  const n = prof.length;
  const i = Math.floor(b);
  return prof[((i % n) + n) % n];
}
/** The SHALLOWEST GR (the gate at its most open) from t0 to t1 ms on a
 *  profile `n` ms long that repeats: one column of the GR graph. */
export function gateGrMin(prof: number[], n: number, t0: number, t1: number): number {
  'worklet';
  let g = 1e9;
  for (let t = Math.floor(t0); t <= Math.floor(t1); t++) {
    const v = prof[((t % n) + n) % n];
    if (v < g) g = v;
  }
  return g;
}

// ── the numbers the words quote (tests re-run every one) ────────────────────
const cache = new Map<string, number[]>();
function profOf(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number): number[] {
  const key = `${thrDb}|${rangeDb}|${holdMs}|${rlsMs}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = gateEventGrProfile(thrDb, rangeDb, holdMs, rlsMs);
  if (cache.size > 300) cache.clear();
  cache.set(key, p);
  return p;
}

/** GR PEAK on the SOUND EVENT (dB, ≥ 0): the most the sound event is turned
 *  down, from the end of its 10 ms rise to its last moment. 0.0 when the gate
 *  stays open for the whole event; the RANGE amount when it closes all the
 *  way, or never opens. This is the MODEL number the GR readout and the GR
 *  graph show while nothing is measured. */
export function gateEventGrPeakDb(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number): number {
  const p = profOf(thrDb, rangeDb, holdMs, rlsMs);
  let top = 0;
  for (let m = GATE_EVENT_RISE_MS; m < GATE_EVENT_MS; m++) if (p[m] > top) top = p[m];
  return top;
}
/** The GR `ms` after the event starts (dB, ≥ 0). */
export function gateEventGrAtMs(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, ms: number): number {
  return gateGrAt(profOf(thrDb, rangeDb, holdMs, rlsMs), ms);
}
/** When the gate STARTS to close (ms after the event starts): the first ms,
 *  after the gate has been open, in which the GR is deeper than 0.05 dB again.
 *  −1 when it never opens, or never starts to close inside the period. */
export function gateEventCloseStartMs(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number): number {
  const p = profOf(thrDb, rangeDb, holdMs, rlsMs);
  let opened = false;
  for (let m = 0; m < p.length; m++) {
    if (!opened) {
      if (p[m] < 0.05) opened = true;
    } else if (p[m] > 0.05) return m;
  }
  return -1;
}
/** When the gate is CLOSED again (ms after the event starts): the first ms
 *  after the close began in which the GR is within 1 dB of the RANGE amount.
 *  −1 when that does not happen inside the period. */
export function gateEventClosedMs(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number): number {
  const p = profOf(thrDb, rangeDb, holdMs, rlsMs);
  const start = gateEventCloseStartMs(thrDb, rangeDb, holdMs, rlsMs);
  if (start < 0) return -1;
  const R = Math.abs(rangeDb);
  for (let m = start; m < p.length; m++) if (p[m] >= R - 1) return m;
  return -1;
}
/** The level a part of the event comes OUT at (dBFS), `ms` after it starts. */
export function gateEventOutDb(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, ms: number): number {
  return gateEventLevelDb(ms + 0.5) - gateEventGrAtMs(thrDb, rangeDb, holdMs, rlsMs, ms);
}

// ── the CLICK (the generator's 5 ms ping, Generator.hpp GenMode::Click) ─────
const CLICK_MS = 5;
const CLICK_DT = 1000 / 48000;
const CLICK_N = 240;

/** THE GATE ON THE CLICK, one beat of the settled train: [the GR in each ms of
 *  the period…] with two numbers appended at the end: the click's loudest
 *  moment on OUT (linear) and the level the gate senses at the click's peak
 *  (linear). The gate senses the click through its 1 ms ATTACK (the engine's
 *  peak detector, every 48 kHz sample), so a 5 ms click reads about 4.6 dB
 *  under its true peak: at THRESH −24 dB or higher the click never opens the
 *  gate. Read the two extras with gateClickOutPeak / gateClickSensedPeak. */
export function gateClickGrProfile(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, periodMs: number): number[] {
  'worklet';
  const R = Math.abs(rangeDb);
  const P = Math.max(20, Math.round(periodMs));
  const thrLin = Math.pow(10, thrDb / 20);
  const peak = Math.pow(10, GATE_EVENT_PEAK_DB / 20);
  const aDet = 1 - Math.exp(-CLICK_DT / GATE_ATTACK_MS);
  const aAtkS = 1 - Math.exp(-CLICK_DT / GATE_ATTACK_MS);
  const aRelS = 1 - Math.exp(-CLICK_DT / (rlsMs > 1 ? rlsMs : 1));
  const aRel = 1 - Math.exp(-1 / (rlsMs > 1 ? rlsMs : 1));
  const prof: number[] = [];
  let g = R;
  let holdLeft = 0;
  let outPk = 0;
  let sensed = 0;
  for (let pass = 0; pass < 2; pass++) {
    // the click itself, sample by sample
    let env = 0;
    outPk = 0;
    sensed = 0;
    let acc = 0;
    let n = 0;
    for (let j = 0; j < CLICK_N; j++) {
      const u = j * CLICK_DT;
      const x = peak * 0.5 * (1 - Math.cos((2 * Math.PI * u) / CLICK_MS)) * Math.abs(Math.sin(2 * Math.PI * u));
      if (x > env) env += aDet * (x - env); // the sensor rises at ATTACK; it falls only after the click (below)
      if (env > sensed) sensed = env;
      if (env > thrLin) {
        holdLeft = holdMs;
        g += aAtkS * (0 - g);
      } else if (holdLeft > 0) {
        holdLeft -= CLICK_DT;
      } else {
        g += aRelS * (R - g);
      }
      const out = x * Math.pow(10, -g / 20);
      if (out > outPk) outPk = out;
      acc += g;
      n++;
      if (n === 48) {
        if (pass === 1) prof.push(acc / n);
        acc = 0;
        n = 0;
      }
    }
    // after the click: silence, so the gate holds, then closes
    for (let m = CLICK_MS; m < P; m++) {
      if (holdLeft > 0) holdLeft -= 1;
      else g += aRel * (R - g);
      if (pass === 1) prof.push(g);
    }
  }
  prof.push(outPk);
  prof.push(sensed);
  return prof;
}
/** The click's loudest moment on OUT (linear) from a gateClickGrProfile. */
export function gateClickOutPeak(prof: number[]): number {
  'worklet';
  return prof[prof.length - 2];
}
/** The level the gate senses at the click's peak (linear). */
export function gateClickSensedPeak(prof: number[]): number {
  'worklet';
  return prof[prof.length - 1];
}
/** The GR of the click train at time `t` ms (any time; the train repeats). */
export function gateClickGrAt(prof: number[], t: number): number {
  'worklet';
  const P = prof.length - 2;
  return prof[Math.floor(((t % P) + P) % P)];
}
/** The click's loudest moment going IN (linear): just under the lab's
 *  −20 dBFS peak (−20.2 dBFS), the same samples gateClickGrProfile walks. */
const CLICK_IN_PEAK = (() => {
  const peak = Math.pow(10, GATE_EVENT_PEAK_DB / 20);
  let top = 0;
  for (let j = 0; j < CLICK_N; j++) {
    const u = j * CLICK_DT;
    const x = peak * 0.5 * (1 - Math.cos((2 * Math.PI * u) / CLICK_MS)) * Math.abs(Math.sin(2 * Math.PI * u));
    if (x > top) top = x;
  }
  return top;
})();
/** GR PEAK on the CLICK (dB, 0 to the RANGE amount): HOW MUCH QUIETER THE
 *  CLICK COMES OUT, its loudest moment on OUT against its loudest moment on
 *  IN, in one beat of the settled train. The same meaning as on the sound
 *  event: the most the SOUND is turned down (the silence between clicks is not
 *  sound). The gate is still opening as the 5 ms click passes, so it reads
 *  about 5 dB at THRESH −50 dB and 9.5 dB at −35 dB (RANGE −40 dB, 90 BPM); a
 *  higher THRESH opens the gate later, so the click loses more; at −24 dB or
 *  higher the gate never opens and it reads the RANGE amount.
 *  (Until 2026-12-04 this was the deepest GR in the whole beat, silence
 *  included: it read the RANGE amount at every THRESH, so the readout did not
 *  answer to the slider. Owner's check that day: every control must show on
 *  its readout.) */
export function gateClickGrPeakDb(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, periodMs: number): number {
  const R = Math.abs(rangeDb);
  const out = gateClickOutPeak(gateClickGrProfile(thrDb, rangeDb, holdMs, rlsMs, periodMs));
  if (!(out > 0)) return R;
  const g = 20 * Math.log10(CLICK_IN_PEAK / out);
  return g < 0 ? 0 : g > R ? R : g;
}
/** The DEEPEST GR in one beat of the settled click train (dB): how far the
 *  gate closes between two clicks. The bottom of the GR graph on the CLICK. */
export function gateClickDeepestDb(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, periodMs: number): number {
  const p = gateClickGrProfile(thrDb, rangeDb, holdMs, rlsMs, periodMs);
  let top = 0;
  for (let m = 0; m < p.length - 2; m++) if (p[m] > top) top = p[m];
  return top;
}

// ── PINK NOISE (the drawing's model: a level that wanders a little) ─────────
function gateHash(n: number): number {
  'worklet';
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}
/** The top of the noise's level on the display (dBFS). Four checks, 2026-12-05:
 *  the phone's PINK NOISE (Generator.hpp pink() at −20 dB: −34 dBFS RMS, peaks
 *  near −21) is sensed by the engine's gate (1 ms attack) between about −27 and
 *  −33 dBFS. At THRESH −21 the engine's gate never opened, so the old step 6
 *  (THRESH −21, the drawing's noise at −20 … −23) showed chatter the learner
 *  could not hear. Engine, simulated (scratchpad pinksim.mjs, 10 s): THRESH −30,
 *  RLS 20, HOLD 0 → 144 closes, 40 dB deep; HOLD 300 → none; RLS 500 → none.
 *  The drawing's noise keeps its shape and moves down 9 dB, so every number
 *  of the old table holds 9 dB lower (THRESH −30 now plays −21's part). */
export const GATE_NOISE_TOP_DB = -29;
/** The noise's level (dBFS) at time tMs: it wanders up to 3 dB under
 *  GATE_NOISE_TOP_DB, smooth over about 6 ms (the shape of fxAnim dynLevelDb,
 *  kind 2, and of the Limiter's noise, 9 dB lower). */
export function gateNoiseLevelDb(tMs: number): number {
  'worklet';
  const u = tMs / 6;
  const i = Math.floor(u);
  const f = u - i;
  const a = gateHash(i * 1.37 + 3.1);
  const b = gateHash((i + 1) * 1.37 + 3.1);
  return GATE_NOISE_TOP_DB - 3 * (a + (b - a) * f);
}
/** THE GATE ON THE NOISE across `n` steps of `dt` ms ending at time `tEnd`
 *  (the newest step last), after a pre-roll long enough to settle: the GR in
 *  each step, its deepest moment. The same model as the sound event. */
export function gateNoiseGrRun(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number, tEnd: number, n: number, dt: number): number[] {
  'worklet';
  const R = Math.abs(rangeDb);
  const sub = Math.max(1, Math.ceil(dt));
  const ds = dt / sub;
  const aAtk = 1 - Math.exp(-ds / GATE_ATTACK_MS);
  const aRel = 1 - Math.exp(-ds / (rlsMs > 1 ? rlsMs : 1));
  const pre = Math.ceil(Math.min(2500, Math.max(300, 5 * rlsMs + holdMs)) / dt);
  const out: number[] = [];
  let g = R;
  let holdLeft = 0;
  let t = tEnd - (n + pre) * dt;
  for (let k = 0; k < pre + n; k++) {
    let deep = 0;
    for (let s = 0; s < sub; s++) {
      if (gateNoiseLevelDb(t) > thrDb) {
        holdLeft = holdMs;
        g += aAtk * (0 - g);
      } else if (holdLeft > 0) {
        holdLeft -= ds;
      } else {
        g += aRel * (R - g);
      }
      if (g > deep) deep = g;
      t += ds;
    }
    if (k >= pre) out.push(deep);
  }
  return out;
}
/** On the noise, over 3 s of it: [the deepest GR, how many times the gate
 *  closed by more than 3 dB and opened again]. A high count with RLS 20 ms and
 *  HOLD 0 ms is CHATTER; HOLD or a slower RLS brings it down. */
export function gateNoiseStats(thrDb: number, rangeDb: number, holdMs: number, rlsMs: number): { deepestDb: number; closes: number } {
  const run = gateNoiseGrRun(thrDb, rangeDb, holdMs, rlsMs, 6000, 3000, 1);
  let deepest = 0;
  let closes = 0;
  let shut = false;
  for (const g of run) {
    if (g > deepest) deepest = g;
    if (!shut && g > 3) {
      shut = true;
      closes++;
    } else if (shut && g < 1) shut = false;
  }
  return { deepestDb: deepest, closes };
}
