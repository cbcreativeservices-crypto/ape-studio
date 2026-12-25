/**
 * Time-family ear modules — Wave 3 (spec §2 M8/M13/M12/M9):
 *   M8 Delay Recognition · M13 Comb Filtering · M12 Polarity & Phase ·
 *   M9 Reverb Recognition (everything reverb is labeled "(emulation)").
 *
 * All copy is NEW COPY — owner review.
 */
import {
  pinkNoise, mixDelayed, reverb, gainDb, rmsDb, fadeEdges, REVERB_RT60,
  type Mono, type ReverbSpace,
} from '../earDsp';
import type { EarModule, EarTrial } from '../earTypes';
import {
  rngFor, pickInt, choice, shuffled, drumPattern, pluckPattern, presentMatched, presentFixed, type Rng,
} from './common';

// D41 J1: per-clip −20 dBFS RMS pushed reverb, comb and polarity sums past
// full scale, where encodeWav clamps them.
//  • A/B and ABX sets → presentMatched: ONE shared gain per trial, so the
//    clips stay loudness-matched AND peak at or under −1 dBFS.
//  • One-clip "which one?" trials → a FIXED level per module and level
//    (ONE_CLIP_DB below), the same for every answer, so loudness never tells
//    the answer and a trial renders only the clip it plays.
//
// ONE_CLIP_DB derivation (2026-11-01, offline): for 300 random sources (100
// for reverb), EVERY answer in the level's deck was rendered and presented
// at −20 dBFS RMS. The worst peak in brackets sets the highest RMS that keeps
// every answer at or under −1 dBFS; each constant sits ≥ 1 dB under that
// (presentFixed fades before it sets the RMS, which can lift a peak by up to
// ~0.3 dB against that measurement; the margin absorbs it).
// presentFixed's ceiling stays on as a guard that only ever turns DOWN; the
// tests show it never fires over many seeds (test/earMatchedPeak_20261101).
const ONE_CLIP_DB = {
  delay: -22.5, // worst peak 1.05× at −20 (all four times, 1.6 s pad) → max −21.4
  polarity2: -29, // 2.22× → max −27.9
  polarity3: -27.5, // 1.84× → max −26.3
  reverb2: -24.5, // 1.30× (4 spaces × 3 decays) → max −23.3
  reverb3: -24, // 1.22× (room/hall/plate) → max −22.7
  reverb4: -24, // 1.22× (all five) → max −22.7
  reverb5: -23, // 1.10× (4 spaces × bright/dark) → max −21.8
} as const;

/** A one-clip trial's clip at its fixed level; the ceiling only turns down. */
const presentOne = (x: Mono, rmsTargetDb: number): Mono => presentFixed(x, rmsTargetDb);

// ————————————————————————————— M8 · Delay —————————————————————————————————

const DELAYS = [500, 250, 100, 50]; // ms, ladder order L1→L4
const DELAY_CHIPS = [50, 100, 250, 500];
/** Tail pad for the one-clip "how long?" trial: sized for the LONGEST time,
 *  so every answer's clip is the same length (a pad that grew with the asked
 *  delay made the clip — and the lit ▶ — last 2.2–3.1 s by answer). */
const LONGEST_DELAY_MS = Math.max(...DELAYS);

/** Dry pluck + one echo at −6 dB; ≥250 ms trials add a 0.15 tap at 2×delay (no feedback), giving repeats at d, 2d, 3d (−6, −16.5, −22.5 dB). */
function withEcho(x: Mono, delayMs: number): Mono {
  let y = mixDelayed(x, delayMs, 0.5);
  if (delayMs >= 250) y = mixDelayed(y, delayMs * 2, 0.15);
  return y;
}

/** Truthful description of what withEcho() actually rendered. */
// NEW COPY
const echoDesc = (delayMs: number): string =>
  delayMs >= 250
    ? `Three repeats, ${delayMs} ms apart — the first 6 dB down, then about 16 and 22 dB down.`
    : `One echo, ${delayMs} ms behind each pluck, 6 dB down.`;

export const M8_DELAY: EarModule = {
  id: 'delay',
  num: '8',
  title: 'Delay Recognition',
  blurb: 'Hear separate echoes and name their delay time, from 500 ms down to 50 ms, where they start to blend into the sound.',
  phones: 'any',
  // Plain words (owner 2026-11-15, D62 ET-03): was "Temporal, not spectral".
  playbackNote: 'This is about timing, not tone, so any speaker or headphones work.',
  // NEW COPY
  listenFor: 'Find the repeat after each pluck and feel the gap. Long gaps read as an echo; short ones blur into thickness.',
  levels: 4,
  levelNames: ['500 ms — with 250 ms comparisons', '250 ms and longer', 'Down to 100 ms', 'Down to 50 ms — almost blended'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const delay = DELAYS[Math.min(level, 4) - 1];
    const kind = pickInt(rng, 3);
    const firstOnset = 0.05;
    if (kind === 0) {
      const src = pluckPattern(rng, 0.6 + delay / 500);
      const [dry, wet] = presentMatched([src, withEcho(src, delay)]);
      const wetFirst = rng() < 0.5;
      return {
        clips: [
          { label: 'A', buf: wetFirst ? wet : dry },
          { label: 'B', buf: wetFirst ? dry : wet },
        ],
        question: 'Which clip has a delay on it?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: wetFirst ? 0 : 1,
        reveal: `${echoDesc(delay)} Below about 30–50 ms, an echo blends with the direct sound. The Comb Filtering drill picks up from there.`, // NEW COPY
        seeIt: {
          kind: 'wave',
          clips: [wetFirst ? 0 : 1],
          markersSec: [firstOnset, firstOnset + delay / 1000],
          caption: `Direct sound and its echo, ${delay} ms apart on the ruler.`,
        },
      };
    }
    if (kind === 1) {
      // Three clips, three delays — which is longest?
      const pool = shuffled(rng, DELAY_CHIPS).slice(0, 3);
      const src = pluckPattern(rng, 1.1);
      const bufs = presentMatched(pool.map((d) => withEcho(src, d)));
      const clips = pool.map((_, i) => ({ label: 'ABC'[i], buf: bufs[i] }));
      const correct = pool.indexOf(Math.max(...pool));
      return {
        clips,
        question: 'Which clip has the longest delay?',
        answers: pool.map((_, i) => ({ label: `Clip ${'ABC'[i]}` })),
        correct,
        reveal: pool.map((d, i) => `${'ABC'[i]} = ${d} ms`).join(' · '),
        seeIt: {
          kind: 'wave',
          clips: [correct],
          markersSec: [firstOnset, firstOnset + Math.max(...pool) / 1000],
          caption: 'The longest gap between a pluck and its repeat.',
        },
      };
    }
    // "How long?" draws from the times unlocked so far (never fewer than two,
    // so L1 still asks something) — a fixed per-level time made the chips
    // answerable from the level badge alone.
    const askDelay = choice(rng, DELAYS.slice(0, Math.max(2, Math.min(level, 4))));
    const src = pluckPattern(rng, 0.6 + LONGEST_DELAY_MS / 500);
    const idx = DELAY_CHIPS.indexOf(askDelay);
    return {
      clips: [{ label: '▶', buf: presentOne(withEcho(src, askDelay), ONE_CLIP_DB.delay) }],
      question: 'About how long is the delay?',
      answers: DELAY_CHIPS.map((d) => ({ label: `${d} ms` })),
      correct: idx,
      near: level <= 2 ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < DELAY_CHIPS.length) : undefined,
      ordered: { low: 'too short', high: 'too long' }, // NEW COPY
      reveal: echoDesc(askDelay),
      seeIt: {
        kind: 'wave',
        clips: [0],
        markersSec: [firstOnset, firstOnset + askDelay / 1000],
        caption: `Read the ruler: ${askDelay} ms from the direct pluck to its echo.`, // NEW COPY
      },
    };
  },
};

// ————————————————————————————— M13 · Comb —————————————————————————————————

const COMB_GAINS_DB = [0, -3, -6, -9]; // ladder: deep → shallow notches

export const M13_COMB: EarModule = {
  id: 'comb',
  num: '13',
  title: 'Comb Filtering',
  // Says what it builds on (D62 ET-02): the hub no longer leaves that unsaid.
  blurb: 'The phasey, hollow sound of a signal meeting a delayed copy of itself. Builds on Delay and Polarity & Phase.',
  phones: 'recommended',
  playbackNote: 'Over speakers, room reflections add comb filtering of their own, which makes this drill harder.',
  // NEW COPY
  listenFor: 'Hollow, phasey, "in a tube" — the comb takes evenly spaced bites out of the tone. Ignore any change in level.',
  levels: 4,
  // Plain words (D62 ET-03); the trials are unchanged.
  levelNames: ['Copy as loud as the sound: deep notches', 'Copy a little quieter (−3 dB)', 'Copy quieter (−6 dB)', 'Copy much quieter (−9 dB): which one is X?'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const g = Math.pow(10, COMB_GAINS_DB[Math.min(level, 4) - 1] / 20);
    // Randomized delay MOVES the notches each trial — learners learn the
    // character, not one notch pattern (spec).
    const delayMs = 0.5 + rng() * 9.5;
    const src = rng() < 0.5 ? pinkNoise(1.6, rng) : drumPattern(1, rng);
    const [dry, combed] = presentMatched([src, mixDelayed(src, delayMs, g)]);
    const notchInfo = `Delayed copy ${delayMs.toFixed(1)} ms behind — notches every ${(1000 / delayMs).toFixed(0)} Hz (spacing = 1 ÷ delay).`;
    if (level >= 4) {
      const xIsA = rng() < 0.5;
      const aIsDry = rng() < 0.5;
      const a = aIsDry ? dry : combed;
      const b = aIsDry ? combed : dry;
      return {
        clips: [
          { label: 'A', buf: a },
          { label: 'B', buf: b },
          { label: 'X', buf: xIsA ? a : b },
        ],
        question: 'X is a copy of one of them. Which?',
        answers: [{ label: 'X is A' }, { label: 'X is B' }],
        correct: xIsA ? 0 : 1,
        reveal: `${aIsDry ? 'B' : 'A'} was comb filtered. ${notchInfo}`,
        // The lower plot is the measured ratio combed ÷ dry (same frames, so
        // the source's own spectrum cancels): the comb's notches, evenly
        // spaced on a linear axis (emulator pass 2026-10-14 — on the log
        // overlay alone they were all but invisible on the drum clip).
        seeIt: {
          kind: 'spectrum',
          clips: [0, 1],
          difference: { of: aIsDry ? 1 : 0, ref: aIsDry ? 0 : 1, maxHz: 5000 },
          caption: `Top: both clips. Below: the combed clip divided by the dry one, measured on a linear axis — a dip every ${(1000 / delayMs).toFixed(0)} Hz. The Wave lab’s interference module shows why.`,
        },
      };
    }
    const combFirst = rng() < 0.5;
    return {
      clips: [
        { label: 'A', buf: combFirst ? combed : dry },
        { label: 'B', buf: combFirst ? dry : combed },
      ],
      question: 'Which clip is comb filtered?',
      answers: [{ label: 'A' }, { label: 'B' }],
      correct: combFirst ? 0 : 1,
      reveal: notchInfo,
      seeIt: {
        kind: 'spectrum',
        clips: [0, 1],
        difference: { of: combFirst ? 0 : 1, ref: combFirst ? 1 : 0, maxHz: 5000 },
        caption: `Top: both clips (a log axis crowds the notches). Below: the combed clip divided by the dry one, measured on a linear axis — a dip every ${(1000 / delayMs).toFixed(0)} Hz.`,
      },
    };
  },
};

// ————————————————————————— M12 · Polarity & Phase ——————————————————————————

export const M12_POLARITY: EarModule = {
  id: 'polarity',
  num: '12',
  title: 'Polarity & Phase',
  blurb: 'Two mics on one source, added together, like the top and bottom mics on a snare drum.',
  phones: 'recommended',
  playbackNote: 'Hearing the low-end loss needs speakers or headphones with real bass; speaker-room phase is covered in the Wave lab.',
  // NEW COPY
  listenFor: 'You hear the same two mics added together, sometimes with one mic’s polarity flipped. Listen for the low end thinning out or vanishing.',
  levels: 3,
  levelNames: ['Identical copies — dramatic', '0.2 ms offset — thin', '0.5 ms + 3 dB mismatch — subtle'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const src = drumPattern(1, rng);
    const offsetMs = level === 1 ? 0 : level === 2 ? 0.2 : 0.5;
    const mismatchDb = level >= 3 ? -3 : 0;
    const mk = (invert: boolean, offset: number): Mono => {
      const out = new Float32Array(src.length);
      const d = Math.round((offset / 1000) * 48000);
      const g = Math.pow(10, mismatchDb / 20) * (invert ? -1 : 1);
      for (let i = 0; i < src.length; i++) {
        out[i] = (src[i] + (i >= d ? g * src[i - d] : 0)) / 2;
      }
      return out;
    };
    const sumIn = mk(false, offsetMs);
    const sumOut = mk(true, offsetMs);
    if (level === 1 || rng() < 0.5) {
      // AB: which sum is fuller? L1 keeps the LEVEL DROP — the documented
      // loudness-matching exemption: full cancellation IS the lesson.
      let a: Mono, b: Mono;
      if (level === 1) {
        const gain = -20 - rmsDb(sumIn);
        a = fadeEdges(gainDb(sumIn, gain));
        b = fadeEdges(gainDb(sumOut, gain));
      } else {
        [a, b] = presentMatched([sumIn, sumOut]);
      }
      const inFirst = rng() < 0.5;
      return {
        clips: [
          { label: 'A', buf: inFirst ? a : b },
          { label: 'B', buf: inFirst ? b : a },
        ],
        question: 'The same two mic copies, summed two ways. Which sum is fuller?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: inFirst ? 0 : 1,
        reveal:
          level === 1
            ? 'In one sum, one copy had its polarity flipped. When one of two identical signals is flipped, they cancel completely, so that clip is digital silence, not a playback fault. The loudness is not re-matched here, so that you can hear the full drop.' // NEW COPY
            : `The flipped sum loses its low end (copies ${offsetMs} ms apart${mismatchDb ? ', 3 dB mismatched' : ''}) — thin, not silent. You can rarely hear a flip on one signal alone. You hear it when the two signals are summed.`,
        seeIt: {
          kind: 'spectrum',
          clips: [0, 1],
          // L1 flipped sum is exact digital silence; SeeItView normalizes each
          // trace to its own peak, so it draws as a flat full-width line, not
          // a hole — the caption must say so (verified 2026-10-31).
          caption:
            level === 1
              ? `Clip ${inFirst ? 'B' : 'A'} canceled to total silence, so its trace is a meaningless flat line, not sound. At levels 2–3 the cancellation is partial and shows as a low-frequency hole.`
              : 'The flipped sum has a clear hole in the low frequencies.',
        },
      };
    }
    // CHIPS: normal / inverted / partial-cancellation on a single sum.
    // At levels 2–3 the "normal" copies are offset too, so the sum is a comb
    // whose FIRST notch sits at 1 ÷ (2 × offset): 2.4 kHz (10 samples) and
    // 1 kHz (24 samples). The truth says so (owner ruling 2026-12-02,
    // labsSound: copy matches the audio) — it used to claim a plain reinforce.
    const offSamples = Math.round((offsetMs / 1000) * 48000);
    const normalTruth = offSamples
      ? `In polarity, ${offsetMs} ms apart — the lows add up; the first comb notch sits high, near ${(24 / offSamples).toFixed(1).replace(/\.0$/, '')} kHz, so the body stays full.`
      : 'In polarity — the copies reinforce.';
    const variants = [
      { label: 'Normal sum', buf: sumIn, truth: normalTruth },
      { label: 'Polarity flipped', buf: sumOut, truth: `One copy flipped${offsetMs ? ` (the copies are ${offsetMs} ms apart)` : ''} — the lows cancel the most.` },
      {
        label: 'Partial cancellation',
        buf: mk(false, 1.2),
        truth: 'In polarity but 1.2 ms late — comb notches from ~400 Hz up, lows intact.', // NEW COPY
      },
    ];
    const idx = pickInt(rng, variants.length);
    const v = variants[idx];
    return {
      clips: [{ label: '▶', buf: presentOne(v.buf, level >= 3 ? ONE_CLIP_DB.polarity3 : ONE_CLIP_DB.polarity2) }],
      question: 'What happened in this mic sum?',
      answers: variants.map((x) => ({ label: x.label })),
      correct: idx,
      reveal: `${v.truth} Every version plays at the same loudness, so judge the tone, not the level.`,
      seeIt: {
        kind: 'spectrum',
        clips: [0],
        caption: 'A flipped copy leaves a hole in the low end. A time offset makes evenly spaced notches. With both at once, you get both problems.',
      },
    };
  },
};

// ————————————————————————————— M9 · Reverb ————————————————————————————————

// Truths describe what the Schroeder render actually does (comb spacing,
// RT60, damping, the spring's AM ripple) — no pre-delay is modelled, so none
// is claimed. NEW COPY.
const SPACES: { key: ReverbSpace; label: string; truth: string }[] = [
  { key: 'room', label: 'Room (emulation)', truth: `Room — small and short: the tail is gone in about ${REVERB_RT60.room} s.` },
  { key: 'chamber', label: 'Chamber (emulation)', truth: `Chamber — a room’s bigger cousin, about ${REVERB_RT60.chamber} s of tail and a touch darker.` },
  { key: 'hall', label: 'Hall (emulation)', truth: `Hall — the long one: a slow, wide bloom that lasts about ${REVERB_RT60.hall} s.` },
  { key: 'plate', label: 'Plate (emulation)', truth: `Plate — thick from the very start, with a bright sheen and about ${REVERB_RT60.plate} s of tail. It does not sound like a room.` },
  { key: 'spring', label: 'Spring (emulation)', truth: 'Spring — the wobbling "boing" ripple in the tail gives it away.' },
];

function padTail(x: Mono, tailSec: number): Mono {
  const out = new Float32Array(x.length + Math.round(tailSec * 48000));
  out.set(x);
  return out;
}

export const M9_REVERB: EarModule = {
  id: 'reverb',
  num: '9',
  title: 'Reverb Recognition',
  blurb: 'Room, chamber, hall, plate, spring — all emulations, not real rooms or units.',
  phones: 'recommended',
  playbackNote: 'Quiet tails vanish on phone speakers.',
  // NEW COPY
  listenFor: 'Ignore the notes and hear the tail: how long it lasts, how fast it blooms, and whether it wobbles.',
  levels: 5,
  // Plain words (D62 ET-03).
  levelNames: ['Dry vs wet (no reverb vs reverb)', 'Short / medium / long', 'Room vs hall vs plate', 'All five spaces', 'Bright vs dark'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const src = pluckPattern(rng, 0.2);
    if (level <= 1) {
      // Each space at its own true RT60 (the reveal quotes it); the tail pad
      // grows with the RT so a hall is never cut off mid-bloom.
      const space = choice(rng, SPACES);
      const pad = Math.max(1.2, REVERB_RT60[space.key] * 0.8);
      const [dry, wet] = presentMatched([
        padTail(src, pad),
        reverb(padTail(src, pad), space.key, REVERB_RT60[space.key], 0.5, 0.5),
      ]);
      const wetFirst = rng() < 0.5;
      return {
        clips: [
          { label: 'A', buf: wetFirst ? wet : dry },
          { label: 'B', buf: wetFirst ? dry : wet },
        ],
        question: 'Which clip has reverb on it?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: wetFirst ? 0 : 1,
        reveal: `${space.truth} Every space here is an emulation, not a real room or unit.`, // (truth already carries the RT)
        seeIt: {
          kind: 'wave',
          clips: [0, 1],
          caption: 'The tail after each pluck is the reverb — the dry clip falls straight to silence.',
        },
      };
    }
    if (level === 2) {
      // RT60 is what the render is BUILT to (earDsp.reverb solves each comb's
      // feedback from it), so the quoted seconds are true, not decorative.
      const decays = [
        { label: 'Short', rt60: 0.5, truth: 'Short decay — RT60 ≈ 0.5 s.' }, // NEW COPY
        { label: 'Medium', rt60: 1.2, truth: 'Medium decay — RT60 ≈ 1.2 s.' },
        { label: 'Long', rt60: 2.5, truth: 'Long decay — RT60 ≈ 2.5 s.' },
      ];
      const idx = pickInt(rng, decays.length);
      const space = choice(rng, SPACES.slice(0, 4));
      const wet = presentOne(reverb(padTail(src, 2.6), space.key, decays[idx].rt60, 0.5, 0.5), ONE_CLIP_DB.reverb2);
      return {
        clips: [{ label: '▶', buf: wet }],
        question: 'How long is the decay?',
        answers: decays.map((d) => ({ label: d.label })),
        correct: idx,
        near: [idx - 1, idx + 1].filter((i) => i >= 0 && i < decays.length),
        ordered: { low: 'too short', high: 'too long' }, // NEW COPY
        reveal: `${decays[idx].truth} This trial used the ${space.label.replace(' (emulation)', '').toLowerCase()} emulation.`, // NEW COPY
        seeIt: {
          kind: 'wave',
          clips: [0],
          caption: 'The slope of the tail shows the RT60, the time the tail takes to fall 60 dB. The Wave lab’s reverb module measures it.',
        },
      };
    }
    if (level === 5) {
      const space = choice(rng, SPACES.slice(0, 4));
      const brightIs = rng() < 0.5;
      const wet = presentOne(reverb(padTail(src, 1.6), space.key, 1.2, brightIs ? 0.9 : 0.12, 0.55), ONE_CLIP_DB.reverb5);
      return {
        clips: [{ label: '▶', buf: wet }],
        question: `Is this ${space.label.toLowerCase()} bright or dark?`,
        answers: [{ label: 'Bright' }, { label: 'Dark' }],
        correct: brightIs ? 0 : 1,
        // No corner frequency is claimed: the damping is a one-pole in each
        // comb loop, so its tilt compounds every pass rather than sitting at
        // one number. NEW COPY.
        reveal: `${brightIs ? 'Bright — light damping, so the top end lives on into the tail.' : 'Dark — heavy damping, so the highs die first and the tail goes woolly.'} The bright and dark versions both use the same ${space.label.replace(' (emulation)', '').toLowerCase()} emulation at the same 1.2 s decay — only the damping differs.`,
        seeIt: {
          kind: 'spectrum',
          clips: [0],
          caption: 'Damping decides how much top end survives into the tail.',
        },
      };
    }
    const deck = level === 3 ? [SPACES[0], SPACES[2], SPACES[3]] : SPACES;
    const idx = pickInt(rng, deck.length);
    const space = deck[idx];
    const wet = presentOne(
      reverb(padTail(src, 2.2), space.key, REVERB_RT60[space.key], 0.5, 0.55),
      level === 3 ? ONE_CLIP_DB.reverb3 : ONE_CLIP_DB.reverb4,
    );
    // Classic confusions earn half credit at L3–L4: room↔chamber, hall↔plate
    // (spec). findIndex → −1 filters out any pair absent from the L3 deck.
    const nearKeys: Record<string, string[]> = { room: ['chamber'], chamber: ['room'], hall: ['plate'], plate: ['hall'] };
    const near = (nearKeys[space.key] ?? [])
      .map((k) => deck.findIndex((s) => s.key === k))
      .filter((i) => i >= 0);
    return {
      clips: [{ label: '▶', buf: wet }],
      question: 'Which space is this? (all emulations)',
      answers: deck.map((s) => ({ label: s.label })),
      correct: idx,
      near: near.length ? near : undefined,
      reveal: `${space.truth} This is an emulation.`,
      seeIt: {
        kind: 'wave',
        clips: [0],
        caption: 'Spaces differ in how thick the tail is and how fast it builds, as well as in decay time.',
      },
    };
  },
};
