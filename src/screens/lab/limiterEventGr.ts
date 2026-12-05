/**
 * limiterEventGr — THE SOUND EVENT of the Limiter lab and the lab's ONE model
 * of what the limiter does to it (rulebook 59 and 63; owner 2026-12-03: "GR
 * display should alwasy follow attack-{hold if any}- release settings. This
 * will be the same for the gate, the limiter, etc...").
 *
 * WHY A SOUND EVENT (the Compression and Gate labs, owner 2026-12-02 to
 * 2026-12-04; builder guide 5B.2: "if two settings give the same picture, the
 * source is wrong"). A limiter catches the PEAKS of a sound and leaves the
 * rest alone. The lab's CLICK is all peak: 5 ms, with silence after it, so
 * "the rest" was never seen, and the drawing had to invent a longer "drum hit"
 * that was never played. The SINE is all "rest": one level, no peak. So the
 * SOUND EVENT here is one 1 kHz note built like a struck note, a LOUD START
 * and then a quieter HELD PART:
 *   - the LOUD START: it jumps to its peak (−20 dBFS) in 10 ms, stays there
 *     15 ms, and drops 12 dB in the next 15 ms;
 *   - the HELD PART: −32 dBFS, to 500 ms;
 *   - a FADE: over 300 ms it dies away.
 * 0.8 s in all, one every 3 s. FxLabScreen plays it by writing the tone's
 * level in 15 ms steps (limitEventSchedule; Generator.hpp fades a start in
 * over 10 ms and glides each level write over 15 ms), so the sound has this
 * shape too. It is the Compression lab's note with a held part 4 dB lower:
 * with the Compression lab's −28 dBFS the opening CEILING (−25 dB) stood only
 * 3 dB over the held part, too close to tell apart on a phone.
 *
 * THE LEVELS ARE CHOSEN FOR THE CEILING SLIDER (−45 to −15 dB, whole dB):
 *   −15 to −20  over the whole sound: nothing is turned down, GR 0.0 (a sound
 *               must go OVER the ceiling; a peak exactly at it does not);
 *   −21 to −31  between the loud start and the held part: only the loud start
 *               is turned down (the opening −25 dB sits here: 5 dB of GR);
 *   −32 to −45  under the held part too: the whole note comes out at the
 *               ceiling, flat (−45 dB: 25 dB of GR on the loud start, 13 dB
 *               on the held part).
 *
 * THE LAB'S MODEL (one model for the GR graph, the GR meter, the GR readout
 * and the sound drawn on OUT). It is the phone's engine, step for step
 * (Effects.hpp DynamicsEffect, LimiterMode):
 *   - a LEVEL SENSOR follows the sound: it rises with it at once (the ATTACK
 *     is fixed at 0.1 ms; this lab has no control for it) and FALLS at the RLS
 *     (RELEASE) speed (one time constant: about 63% of the way after one RLS
 *     time);
 *   - GR = how far the sensor reads OVER the ceiling, in dB; 0 when it reads
 *     under. The ratio is infinite: every dB over is turned down by a dB;
 *   - there is no HOLD and no lookahead.
 * So the GR deepens at once when the sound goes over the ceiling, and climbs
 * back toward 0 dB at the RLS speed when the sound gets quieter: never faster
 * (pinned in test/walkthroughLimiter).
 * On a TONE the sensor reads the wave's peaks. Between two peaks the wave
 * itself is lower, so while it falls the sensor heads for the tone's average
 * height (2/π of its peak) and stops at the peaks of the quieter sound when
 * it meets them. The test re-runs the engine sample by sample (48 kHz) and
 * holds this model to it within 0.6 dB.
 *
 * Pure (no React, no Skia, no imports), like gateEventGr.ts. The functions the
 * drawing calls every frame are worklets; in node the directive is an inert
 * string, so the tests run the very same code.
 */
/** The event's shape (ms after it starts) and its levels (dBFS). */
export const LIMIT_EVENT_PEAK_DB = -20;
export const LIMIT_EVENT_HELD_DB = -32;
/** The engine fades every start in over 10 ms (Generator.hpp env_). */
export const LIMIT_EVENT_RISE_MS = 10;
/** One level write every 15 ms (Generator.hpp kGainRampSec): each new level
 *  is reached in 15 ms, in a straight line in amplitude. */
export const LIMIT_EVENT_STEP_MS = 15;
export const LIMIT_EVENT_DROP_AT = 25;
export const LIMIT_EVENT_HELD_AT = 40;
export const LIMIT_EVENT_FADE_AT = 500;
/** The fade: twenty 15 ms steps of −1.7 dB, down to −66 dBFS (under the
 *  display's floor), so the tone is switched off unheard. */
export const LIMIT_EVENT_FADE_STEP_DB = -1.7;
export const LIMIT_EVENT_MS = 800;
/** One sound event every 3 s (owner 2026-12-02, Compression: "1 every 3 s"). */
export const LIMIT_EVENT_PERIOD_MS = 3000;
/** The limiter's ATTACK: fixed (Effects.hpp forces 0.1 ms in LimiterMode). */
export const LIMIT_ATTACK_MS = 0.1;
/** The GR graph and the GR meter read 0 to −30 dB (the deepest GR the CEILING
 *  slider can ask for is 25 dB: −45 dB under the −20 dBFS peak). */
export const LIMIT_GR_MAX_DB = 30;
/** A falling sensor on a tone heads for the wave's average height. */
const RECT_MEAN = 2 / Math.PI;

/** THE WAVE BOX IS DRAWN IN dB (rule 50, as the Compression and Gate labs'):
 *  the center line is −56 dBFS and the box edge −12 dBFS, so every CEILING
 *  the slider reaches (−45 to −15 dB) stands clear of the center line and of
 *  the edge, and the loud start (−20), the opening ceiling (−25) and the held
 *  part (−32) are three heights the eye can tell apart. */
export const LIMIT_SCALE_FLOOR_DB = -56;
export const LIMIT_SCALE_TOP_DB = -12;

/** A level's height in the wave box: 0 = the center line, 1 = the box edge. */
export function limitLevelFrac(lin: number): number {
  'worklet';
  if (lin <= 0) return 0;
  const f = (20 * Math.log10(lin) - LIMIT_SCALE_FLOOR_DB) / (LIMIT_SCALE_TOP_DB - LIMIT_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}

/** THE GR COLORS (rule 53): a GR depth takes the color of the level the
 *  sound's peak leaves at. 0 dB of GR is the loud start's own color; each dB
 *  deeper is a dB quieter, so the color cools toward blue. */
export function limitGrLevelFrac(grDb: number): number {
  const f = (LIMIT_EVENT_PEAK_DB - Math.max(0, grDb) - LIMIT_SCALE_FLOOR_DB) / (LIMIT_SCALE_TOP_DB - LIMIT_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}

/** A run of 15 ms level steps from `fromDb`: the amplitude `d` ms into it. */
function limitStepped(d: number, fromDb: number, stepDb: number): number {
  'worklet';
  const k = Math.floor(d / LIMIT_EVENT_STEP_MS);
  const f = d / LIMIT_EVENT_STEP_MS - k;
  const a = Math.pow(10, (fromDb + k * stepDb) / 20);
  return a + (Math.pow(10, (fromDb + (k + 1) * stepDb) / 20) - a) * f;
}

/** THE SOUND EVENT'S AMPLITUDE (1 = full scale), u ms after it starts; 0
 *  outside it. Exactly what the engine renders from limitEventSchedule's writes. */
export function limitEventAmp(u: number): number {
  'worklet';
  if (u < 0 || u >= LIMIT_EVENT_MS) return 0;
  const peak = Math.pow(10, LIMIT_EVENT_PEAK_DB / 20);
  if (u < LIMIT_EVENT_RISE_MS) return (u / LIMIT_EVENT_RISE_MS) * peak;
  if (u < LIMIT_EVENT_DROP_AT) return peak;
  if (u < LIMIT_EVENT_HELD_AT) return limitStepped(u - LIMIT_EVENT_DROP_AT, LIMIT_EVENT_PEAK_DB, LIMIT_EVENT_HELD_DB - LIMIT_EVENT_PEAK_DB);
  if (u < LIMIT_EVENT_FADE_AT) return Math.pow(10, LIMIT_EVENT_HELD_DB / 20);
  return limitStepped(u - LIMIT_EVENT_FADE_AT, LIMIT_EVENT_HELD_DB, LIMIT_EVENT_FADE_STEP_DB);
}
/** The same in dBFS (−200 where it is silent). */
export function limitEventLevelDb(u: number): number {
  const a = limitEventAmp(u);
  return a <= 0 ? -200 : 20 * Math.log10(a);
}

/** HOW THE SOUND GETS THE SHAPE (FxLabScreen's paced source): the level to
 *  start the tone at and the level writes that follow, each `[ms after the
 *  start, dB]`, all RELATIVE TO THE PEAK (0 = the lab's −20 dBFS); the tone is
 *  switched off at `offMs`. Each write is the level the shape reaches 15 ms
 *  after it. */
export function limitEventSchedule(): { startDb: number; steps: [number, number][]; offMs: number } {
  const steps: [number, number][] = [];
  const rel = (db: number) => Math.round((db - LIMIT_EVENT_PEAK_DB) * 100) / 100;
  steps.push([LIMIT_EVENT_DROP_AT, rel(LIMIT_EVENT_HELD_DB)]);
  for (let t = LIMIT_EVENT_FADE_AT, db = LIMIT_EVENT_HELD_DB; t < LIMIT_EVENT_MS; t += LIMIT_EVENT_STEP_MS) steps.push([t, rel((db += LIMIT_EVENT_FADE_STEP_DB))]);
  return { startDb: 0, steps, offMs: LIMIT_EVENT_MS };
}

/** ONE MILLISECOND OF THE LEVEL SENSOR on a tone whose peaks are at `x`
 *  (linear): up at once, down at the RLS speed (`aRel` = 1 − e^(−1/RLS)). */
export function limitSensorStep(env: number, x: number, aRel: number): number {
  'worklet';
  if (x >= env) return x;
  const e = env + aRel * (RECT_MEAN * x - env);
  return e < x ? x : e;
}
/** The GR (dB, ≥ 0) for a sensor reading `env` (linear) under a ceiling. */
export function limitGrOf(env: number, ceilDb: number): number {
  'worklet';
  if (env <= 0) return 0;
  const over = 20 * Math.log10(env) - ceilDb;
  return over > 0 ? over : 0;
}

/** THE LIMITER ON THE SOUND EVENT: the GR (dB, 0 = nothing turned down) in
 *  each ms of one period (3 s unless `periodMs` says otherwise), once the
 *  train of events has settled (two periods are run; the second is kept).
 *
 *  `periodMs`: the drawing's travelling picture crosses the display once per
 *  3 s of the clock, but OUT is 2.2 s of the sound wide, so on the picture the
 *  next event follows about 5 s of drawn time behind (fxAnim LimitFlow passes
 *  that). The numbers the words quote all use the real 3 s. */
export function limitEventGrProfile(ceilDb: number, rlsMs: number, periodMs?: number): number[] {
  'worklet';
  // No default parameter: a worklet's default must not name a module constant.
  const P = Math.max(LIMIT_EVENT_MS + 1, Math.round(periodMs == null ? LIMIT_EVENT_PERIOD_MS : periodMs));
  const aRel = 1 - Math.exp(-1 / (rlsMs > 1 ? rlsMs : 1));
  const prof: number[] = [];
  let env = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let m = 0; m < P; m++) {
      env = limitSensorStep(env, m < LIMIT_EVENT_MS ? limitEventAmp(m + 0.5) : 0, aRel);
      if (pass === 1) prof.push(limitGrOf(env, ceilDb));
    }
  }
  return prof;
}

/** The GR the profile gives `b` ms after the event starts. The train
 *  repeats: before the event (b < 0) is the end of the period before it. */
export function limitGrAt(prof: number[], b: number): number {
  'worklet';
  const n = prof.length;
  const i = Math.floor(b);
  return prof[((i % n) + n) % n];
}
/** The DEEPEST GR from t0 to t1 ms on a profile `n` ms long that repeats: one
 *  column of the GR graph (so the short loud start is never lost between two
 *  columns). */
export function limitGrMax(prof: number[], n: number, t0: number, t1: number): number {
  'worklet';
  let g = 0;
  for (let t = Math.floor(t0); t <= Math.floor(t1); t++) {
    const v = prof[((t % n) + n) % n];
    if (v > g) g = v;
  }
  return g;
}

// ── the numbers the words quote (tests re-run every one) ────────────────────
const cache = new Map<string, number[]>();
function profOf(ceilDb: number, rlsMs: number): number[] {
  const key = `${ceilDb}|${rlsMs}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = limitEventGrProfile(ceilDb, rlsMs);
  if (cache.size > 300) cache.clear();
  cache.set(key, p);
  return p;
}

/** GR PEAK on the SOUND EVENT (dB, ≥ 0): the most the sound event is turned
 *  down. 0.0 when nothing goes over the ceiling; else how far the loud start
 *  is over it. This is the MODEL number the GR readout and the GR graph show
 *  while nothing is measured. */
export function limitEventGrPeakDb(ceilDb: number, rlsMs: number): number {
  const p = profOf(ceilDb, rlsMs);
  let top = 0;
  for (let m = 0; m < LIMIT_EVENT_MS; m++) if (p[m] > top) top = p[m];
  return top;
}
/** The GR `ms` after the event starts (dB, ≥ 0). */
export function limitEventGrAtMs(ceilDb: number, rlsMs: number, ms: number): number {
  return limitGrAt(profOf(ceilDb, rlsMs), ms);
}
/** How long after the event starts the GR is back under 0.5 dB for good (ms);
 *  0 when it never leaves 0. */
export function limitEventGrBackMs(ceilDb: number, rlsMs: number): number {
  const p = profOf(ceilDb, rlsMs);
  for (let m = p.length - 1; m >= 0; m--) if (p[m] > 0.5) return m + 1;
  return 0;
}
/** The level a part of the event comes OUT at (dBFS), `ms` after it starts. */
export function limitEventOutDb(ceilDb: number, rlsMs: number, ms: number): number {
  return limitEventLevelDb(ms + 0.5) - limitEventGrAtMs(ceilDb, rlsMs, ms);
}

// ── the CLICK (the generator's 5 ms ping, Generator.hpp GenMode::Click) ─────
const CLICK_MS = 5;
const CLICK_DT = 1000 / 48000;
const CLICK_N = 240;

/** THE LIMITER ON THE CLICK, one beat of the settled train: [the deepest GR in
 *  each ms of the period…] with ONE number appended: the click's loudest
 *  moment on OUT (linear). The click itself is walked sample by sample (the
 *  engine's own law on every 48 kHz sample); after it there is silence, so
 *  the sensor only falls. This limiter cannot look ahead: the click's first
 *  cycles rise faster than the sensor, so its loudest moment on OUT can sit a
 *  few dB over the ceiling. */
export function limitClickGrProfile(ceilDb: number, rlsMs: number, periodMs: number): number[] {
  'worklet';
  const P = Math.max(20, Math.round(periodMs));
  const peak = Math.pow(10, LIMIT_EVENT_PEAK_DB / 20);
  const rls = rlsMs > 1 ? rlsMs : 1;
  const aAtkS = 1 - Math.exp(-CLICK_DT / LIMIT_ATTACK_MS);
  const aRelS = 1 - Math.exp(-CLICK_DT / rls);
  const aRel = 1 - Math.exp(-1 / rls);
  const prof: number[] = [];
  let env = 0;
  let outPk = 0;
  for (let pass = 0; pass < 2; pass++) {
    outPk = 0;
    let deep = 0;
    let n = 0;
    for (let j = 0; j < CLICK_N; j++) {
      const u = j * CLICK_DT;
      const x = peak * 0.5 * (1 - Math.cos((2 * Math.PI * u) / CLICK_MS)) * Math.abs(Math.sin(2 * Math.PI * u));
      env += (x > env ? aAtkS : aRelS) * (x - env);
      const g = limitGrOf(env, ceilDb);
      const out = x * Math.pow(10, -g / 20);
      if (out > outPk) outPk = out;
      if (g > deep) deep = g;
      n++;
      if (n === 48) {
        if (pass === 1) prof.push(deep);
        deep = 0;
        n = 0;
      }
    }
    for (let m = CLICK_MS; m < P; m++) {
      env += aRel * (0 - env);
      if (pass === 1) prof.push(limitGrOf(env, ceilDb));
    }
  }
  prof.push(outPk);
  return prof;
}
/** The click's loudest moment on OUT (linear) from a limitClickGrProfile. */
export function limitClickOutPeak(prof: number[]): number {
  'worklet';
  return prof[prof.length - 1];
}
/** GR PEAK on the CLICK (dB, ≥ 0): the deepest GR in one beat of the settled
 *  train (on the click itself). */
export function limitClickGrPeakDb(ceilDb: number, rlsMs: number, periodMs: number): number {
  const p = limitClickGrProfile(ceilDb, rlsMs, periodMs);
  let top = 0;
  for (let m = 0; m < p.length - 1; m++) if (p[m] > top) top = p[m];
  return top;
}
/** The SHALLOWEST GR in one beat of the settled click train (dB): how far the
 *  GR climbs back before the next click. 0.0 = all the way. */
export function limitClickGrLowDb(ceilDb: number, rlsMs: number, periodMs: number): number {
  const p = limitClickGrProfile(ceilDb, rlsMs, periodMs);
  let low = 1e9;
  for (let m = 0; m < p.length - 1; m++) if (p[m] < low) low = p[m];
  return low;
}

// ── a steady tone, and PINK NOISE (the drawing's model) ─────────────────────
/** A steady tone peaking at −20 dBFS: the GR holds still at how far the tone
 *  is over the ceiling (the limiter's sum: GR = peak − CEILING). */
export function limitSteadyGrDb(ceilDb: number): number {
  'worklet';
  const over = LIMIT_EVENT_PEAK_DB - ceilDb;
  return over > 0 ? over : 0;
}
function limitHash(n: number): number {
  'worklet';
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}
/** The noise's level (dBFS) at time tMs: it wanders up to 3 dB under its
 *  −20 dBFS peaks, smooth over about 6 ms. The same numbers as the Gate lab's
 *  noise (gateEventGr gateNoiseLevelDb; a test pins the two equal). Not a
 *  measurement of the phone's pink noise. */
export function limitNoiseLevelDb(tMs: number): number {
  'worklet';
  const u = tMs / 6;
  const i = Math.floor(u);
  const f = u - i;
  const a = limitHash(i * 1.37 + 3.1);
  const b = limitHash((i + 1) * 1.37 + 3.1);
  return LIMIT_EVENT_PEAK_DB - 3 * (a + (b - a) * f);
}
/** THE LIMITER ON THE NOISE across `n` steps of `dt` ms ending at time `tEnd`
 *  (the newest step last), after a pre-roll long enough to settle: the deepest
 *  GR in each step. The noise's level wanders up to 3 dB under its −20 dBFS
 *  peaks (limitNoiseLevelDb: the drawing's noise, not a measurement of the
 *  phone's). */
export function limitNoiseGrRun(ceilDb: number, rlsMs: number, tEnd: number, n: number, dt: number): number[] {
  'worklet';
  const rls = rlsMs > 1 ? rlsMs : 1;
  const sub = Math.max(1, Math.ceil(dt));
  const ds = dt / sub;
  const aRel = 1 - Math.exp(-ds / rls);
  const pre = Math.ceil(Math.min(2500, Math.max(300, 5 * rls)) / dt);
  const out: number[] = [];
  let env = 0;
  let t = tEnd - (n + pre) * dt;
  for (let k = 0; k < pre + n; k++) {
    let deep = 0;
    for (let s = 0; s < sub; s++) {
      const x = Math.pow(10, limitNoiseLevelDb(t) / 20);
      env = x >= env ? x : env + aRel * (x - env);
      const g = limitGrOf(env, ceilDb);
      if (g > deep) deep = g;
      t += ds;
    }
    if (k >= pre) out.push(deep);
  }
  return out;
}
/** On the noise, over 3 s of it: the deepest GR (dB). */
export function limitNoiseGrPeakDb(ceilDb: number, rlsMs: number): number {
  const run = limitNoiseGrRun(ceilDb, rlsMs, 6000, 3000, 1);
  let top = 0;
  for (const g of run) if (g > top) top = g;
  return top;
}
