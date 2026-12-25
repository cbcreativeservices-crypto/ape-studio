/**
 * Tone-family ear modules — Wave 1 (spec §2 M1–M4):
 *   M1 Frequency Recognition · M2 EQ Recognition · M3 Band Identification ·
 *   M4 Noise & Waveform Identification.
 *
 * Pure trial factories: everything audible AND everything drawn comes from the
 * same rendered buffers. All copy is NEW COPY — owner review.
 */
import {
  sine, classicWave, harmonicComplex, whiteNoise, pinkNoise, brownNoise,
  peakEq, lowShelf, highShelf, applyBiquad, bandDb, SR, type Biquad, type Mono,
} from '../earDsp';
import type { EarModule, EarProgram, EarTrial } from '../earTypes';
import { loopSlice } from '../../audio/resample';
import {
  rngFor, pickInt, choice, shuffled, ISO_THIRDS, ISO_OCTAVES, ISO_HALVES,
  hzLabel, present, presentTone, lfMakeupDb, type Rng,
} from './common';

// ————————————————————————————— M1 · Frequency —————————————————————————————

const TONE_SEC = 1.5;

function m1Pool(level: number, subBassOk: boolean): number[] {
  const pool = level <= 1 ? ISO_OCTAVES : level === 2 ? ISO_HALVES : [...ISO_THIRDS];
  return subBassOk ? [...pool] : pool.filter((f) => f > 80);
}

function m1Tone(freq: number, rng: Rng, seconds = TONE_SEC): Mono {
  return presentTone(sine(freq, seconds, rng() * Math.PI * 2), freq);
}

function m1NameTheBand(level: number, rng: Rng, subBassOk: boolean): EarTrial {
  const pool = m1Pool(level, subBassOk);
  const idx = pickInt(rng, pool.length);
  const freq = pool[idx];
  const makeup = lfMakeupDb(freq);
  return {
    clips: [{ label: '▶', buf: m1Tone(freq, rng) }],
    question: 'Which frequency is this tone?',
    answers: pool.map((f) => ({ label: hzLabel(f) })),
    correct: idx,
    near: level === 3 ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < pool.length) : undefined,
    ordered: { low: 'too low', high: 'too high' }, // NEW COPY
    reveal:
      `${hzLabel(freq)} sine, 1.5 s.` +
      (makeup > 0
        ? ` This low tone gets +${makeup.toFixed(1)} dB makeup so that it sounds about as loud as higher tones — a rough match, not a calibrated level.`
        : ''),
    seeIt: {
      kind: 'spectrum',
      clips: [0],
      highlightHz: freq,
      caption: `A pure sine puts all its energy in one place: ${hzLabel(freq)}.`,
    },
  };
}

function m1HigherLower(level: number, rng: Rng, subBassOk: boolean): EarTrial {
  // Ladder: 2 octaves → 1 → 1/3 → 1/6 apart.
  const stepThirds = [6, 3, 1, 0.5][Math.min(level, 4) - 1];
  const pool = m1Pool(4, subBassOk); // full grid for placement
  const span = Math.max(1, Math.round(stepThirds));
  const i0 = pickInt(rng, pool.length - span);
  const f1 = pool[i0];
  // 1/6-octave case: nudge by ~12% off-grid so the pair is genuinely 1/6 apart.
  const f2 = stepThirds >= 1 ? pool[i0 + span] : f1 * Math.pow(2, 1 / 6);
  const firstHigher = rng() < 0.5;
  const [a, b] = firstHigher ? [f2, f1] : [f1, f2];
  return {
    clips: [
      { label: 'A', buf: m1Tone(a, rng) },
      { label: 'B', buf: m1Tone(b, rng) },
    ],
    question: 'Which tone is higher?',
    answers: [{ label: 'A is higher' }, { label: 'B is higher' }],
    correct: firstHigher ? 0 : 1,
    reveal: `A = ${hzLabel(Math.round(a))}, B = ${hzLabel(Math.round(b))}.`,
    seeIt: {
      kind: 'spectrum',
      clips: [0, 1],
      caption: 'Two sines — the higher peak sits further right on the log axis.',
    },
  };
}

function m1FindTarget(level: number, rng: Rng, subBassOk: boolean): EarTrial {
  const pool = m1Pool(level, subBassOk);
  const targetIdx = pickInt(rng, pool.length);
  const target = pool[targetIdx];
  const others = shuffled(rng, pool.filter((_, i) => i !== targetIdx)).slice(0, 2);
  const order = shuffled(rng, [target, ...others]);
  const correct = order.indexOf(target);
  return {
    clips: order.map((f, i) => ({ label: 'ABC'[i], buf: m1Tone(f, rng) })),
    question: `Which clip is ${hzLabel(target)}?`,
    answers: order.map((_, i) => ({ label: `Clip ${'ABC'[i]}` })),
    correct,
    reveal: order.map((f, i) => `${'ABC'[i]} = ${hzLabel(f)}`).join(' · '),
    seeIt: {
      kind: 'spectrum',
      clips: [0, 1, 2],
      highlightHz: target,
      caption: `The target band is highlighted — one clip's peak lands in it.`,
    },
  };
}

export const M1_FREQUENCY: EarModule = {
  id: 'frequency',
  num: '1',
  title: 'Frequency Recognition',
  blurb: 'Name the frequency of pure tones on the third-octave grid that EQs and analyzers use. This is the base skill of ear training.',
  phones: 'recommended',
  playbackNote: 'Phone speakers lose most of the low end: 63–80 Hz is absent, and tones up to about 200 Hz are weak. Use headphones, volume turned down first, for the low trials.',
  // NEW COPY
  listenFor: 'Fix 1 kHz in your head first. Below it, tones sound heavier, then boomy. Above it, they sound edgy, then sizzly.',
  levels: 4,
  levelNames: ['Octave centers', 'Every other third-octave', 'Third-octave, neighbor = half credit', 'Third-octave, exact'], // NEW COPY (L3)
  hasSubBassTrials: true,
  makeTrial: (level, seed, opts) => {
    const rng = rngFor(seed);
    const subBassOk = opts?.subBassOk !== false;
    const kind = pickInt(rng, 3);
    if (kind === 1) return m1HigherLower(level, rng, subBassOk);
    if (kind === 2) return m1FindTarget(level, rng, subBassOk);
    return m1NameTheBand(level, rng, subBassOk);
  },
};

// ————————————————————————————— M2 · EQ ————————————————————————————————————

/** Program-material surrogate (spec: V2 = real stems, marked). With a real
 *  `program` (earPrograms — a decoded recording, mono 48 kHz) the source is a
 *  slice of it instead, starting within its first half-second so the chord's
 *  body is in the clip; a clip shorter than the trial loops. Without one the
 *  draw is exactly the original surrogate (same RNG use, same trials). */
function eqSource(rng: Rng, seconds = 1.6, program?: EarProgram): Mono {
  if (program) {
    const want = Math.round(seconds * SR);
    const n = program.mono.length;
    const start = n > want ? Math.floor(rng() * Math.min(0.5 * SR, n - want)) : 0;
    return loopSlice([program.mono], start, want, Math.round(0.02 * SR))[0];
  }
  return rng() < 0.5
    ? pinkNoise(seconds, rng)
    : harmonicComplex(110 * Math.pow(2, rng()), seconds, 1);
}

/** Honest line when a recording was asked for but this move could not be
 *  heard in it, so the self-verify fell back to pink noise. */
// NEW COPY
const programFallbackNote = (p: EarProgram) =>
  ` (The ${p.name} has too little energy for this move, so this trial used pink noise.)`;

type EqMove = { filter: Biquad; freq: number; gain: number; shape: 'peak' | 'shelf' | 'narrow' };

const EQ_AMOUNTS = [12, 9, 6, 3]; // dB magnitude per level (ladder order)

/** `gainMag` overrides the level's magnitude — the AMOUNT question draws it
 *  from the ladder's unlocked set, otherwise "by how much?" at level 2 is
 *  always 9 dB and the question carries no information. */
function eqMove(level: number, rng: Rng, gainMag = EQ_AMOUNTS[Math.min(level, 4) - 1]): EqMove {
  // Boosts before cuts at each level (cuts are measurably harder — Bech).
  const boost = level <= 1 ? true : rng() < 0.55;
  const gain = boost ? gainMag : -gainMag;
  const centers = ISO_OCTAVES.filter((f) => f >= 125 && f <= 8000);
  const freq = choice(rng, centers);
  if (level >= 3 && rng() < 0.3) {
    // Shelves join the deck at L3 (spec ladder).
    const lowSide = freq <= 500;
    return {
      filter: lowSide ? lowShelf(freq, gain) : highShelf(freq, gain),
      freq, gain, shape: 'shelf',
    };
  }
  const narrow = level >= 3 && rng() < 0.35;
  return { filter: peakEq(freq, gain, narrow ? 4.0 : 1.4), freq, gain, shape: narrow ? 'narrow' : 'peak' };
}

function shapeName(m: EqMove): string {
  return m.shape === 'shelf' ? (m.freq <= 500 ? 'low shelf' : 'high shelf') : m.shape === 'narrow' ? 'narrow bell (Q 4.0)' : 'wide bell (Q 1.4)';
}

export const M2_EQ: EarModule = {
  id: 'eq',
  num: '2',
  title: 'EQ Recognition',
  blurb: 'Compare A and B: the same source, with one EQ move on B. Name the frequency, direction, and amount.',
  phones: 'recommended',
  playbackNote: 'Low-shelf trials need speakers or headphones with real bass.',
  // NEW COPY
  listenFor: 'Play A, then B, then A again. Ask what B has MORE of (boost) or LESS of (cut) — never which is louder; they are level-matched.',
  levels: 4,
  levelNames: ['+12 dB wide boosts', '±9 dB boost + cut', '±6 dB, shelves + narrow', '±3 dB, all filter types — amount questions use 3–12 dB'],
  realSources: true,
  makeTrial: (level, seed, opts) => {
    const rng = rngFor(seed);
    const program = opts?.program;
    // Question first, because the AMOUNT question needs a magnitude drawn
    // from the unlocked set (L2: 12 or 9 · L3: 12/9/6 · L4: all four). At L1
    // only 12 dB exists, so L1 asks frequency or direction only.
    // L1 is boosts only (its level name): a direction question there was always "Boost" — a free
    // answer (toddler P1 2026-12-01). The draw is kept so every later roll of a seed is unchanged.
    const qDraw = level <= 1 ? pickInt(rng, 2) : pickInt(rng, 3);
    const q = level <= 1 ? 0 : qDraw;
    const rollMag = () => (q === 2 ? choice(rng, EQ_AMOUNTS.slice(0, Math.min(level, 4))) : undefined);
    // A harmonic-complex source has DISCRETE partials — an EQ centre can land
    // where the source has no energy, making the "change" inaudible. So the
    // factory MEASURES its own render and re-rolls until the stated move is
    // genuinely in the sound (≥60% of the stated dB at the centre, right sign).
    let src = eqSource(rng, 1.6, program);
    let fellBack = false;
    let move = eqMove(level, rng, rollMag());
    let dry = present(src);
    let wet = present(applyBiquad(src, move.filter));
    for (let attempt = 0; attempt < 6; attempt++) {
      // A shelf gives only about half its gain AT its corner: measure an octave inside it, where the
      // stated gain is really in the sound (toddler P1 2026-12-01 — at the corner almost every shelf
      // failed this check, so L3/L4 practically never played one).
      const c = Math.min(move.shape === 'shelf' ? (move.freq <= 500 ? move.freq / 2 : move.freq * 2) : move.freq, 16000);
      const delta = bandDb(wet, c, 0.33) - bandDb(dry, c, 0.33);
      if (Math.sign(delta) === Math.sign(move.gain) && Math.abs(delta) >= Math.abs(move.gain) * 0.6) break;
      // Last resort is pink noise — continuous spectrum, always verifies.
      fellBack = attempt >= 4;
      src = fellBack ? pinkNoise(1.6, rng) : eqSource(rng, 1.6, program);
      move = eqMove(level, rng, rollMag());
      dry = present(src);
      wet = present(applyBiquad(src, move.filter));
    }
    const reveal =
      `${move.gain > 0 ? '+' : ''}${move.gain} dB ${shapeName(move)} at ${hzLabel(move.freq)} — loudness re-matched so only tone changed.` +
      (program && fellBack ? programFallbackNote(program) : '');
    const base = {
      ...(program && !fellBack ? { source: program.name } : {}),
      clips: [
        { label: 'A', buf: dry },
        { label: 'B', buf: wet },
      ],
      reveal,
      seeIt: {
        kind: 'spectrum' as const,
        clips: [0, 1],
        highlightHz: move.freq,
        caption: 'Dry vs processed spectra — the EQ move is the gap between the curves.',
      },
    };
    if (q === 0) {
      const centers = ISO_OCTAVES.filter((f) => f >= 125 && f <= 8000);
      const idx = centers.indexOf(move.freq);
      return {
        ...base,
        question: 'B has one EQ move. Around which frequency?',
        answers: centers.map((f) => ({ label: hzLabel(f) })),
        correct: idx,
        near: [idx - 1, idx + 1].filter((i) => i >= 0 && i < centers.length),
        ordered: { low: 'too low', high: 'too high' }, // NEW COPY
      };
    }
    if (q === 1) {
      return {
        ...base,
        question: 'Is B boosted or cut?',
        answers: [{ label: 'Boost' }, { label: 'Cut' }],
        correct: move.gain > 0 ? 0 : 1,
      };
    }
    const steps = [3, 6, 9, 12];
    const idx = steps.indexOf(Math.abs(move.gain));
    return {
      ...base,
      question: `By about how much is B ${move.gain > 0 ? 'boosted' : 'cut'}?`, // NEW COPY (direction stated — this trial tests size only)
      answers: steps.map((s) => ({ label: `${s} dB` })),
      correct: idx,
      near: level <= 2 ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < steps.length) : undefined,
      ordered: { low: 'too small', high: 'too big' }, // NEW COPY
    };
  },
};

// ————————————————————————————— M3 · Band ID ———————————————————————————————

type Band = { label: string; lo: number; hi: number; c: number; coarse: boolean };
export const BANDS: Band[] = [
  { label: 'Sub Bass', lo: 20, hi: 60, c: 35, coarse: false },
  { label: 'Bass', lo: 60, hi: 250, c: 122, coarse: true },
  { label: 'Low Mid', lo: 250, hi: 500, c: 354, coarse: false },
  { label: 'Mid', lo: 500, hi: 2000, c: 1000, coarse: true },
  { label: 'Upper Mid', lo: 2000, hi: 4000, c: 2830, coarse: false },
  { label: 'Presence', lo: 4000, hi: 6000, c: 4900, coarse: true },
  { label: 'Brilliance', lo: 6000, hi: 16000, c: 9800, coarse: true },
  { label: 'Air', lo: 16000, hi: 22000, c: 17500, coarse: false },
];

export const M3_BAND: EarModule = {
  id: 'band',
  num: '3',
  title: 'Band Identification',
  blurb: 'Hear which of the 8 named bands an EQ move landed in, and learn the band names engineers use.',
  phones: 'recommended',
  // The trials were never marked (owner ruling 2026-12-02, labsSound): the note says only what is true.
  playbackNote: 'Phone speakers can’t play Sub Bass, and Air is hard to hear on them. You can choose to skip sub-bass trials.',
  // NEW COPY
  listenFor: 'Name the region, not a number: boom (Bass), mud (Low Mid), honk (Mid), bite (Upper Mid), edge (Presence), sparkle (Brilliance).',
  levels: 4,
  // Plain words, no ± (owner 2026-11-15, D62 ET-03); the trials are unchanged.
  levelNames: ['12 dB up or down, 4 broad bands', '9 dB up or down, all 8 bands', '6 dB up or down, all 8', '4 dB up or down, exact band only'],
  hasSubBassTrials: true,
  realSources: true,
  makeTrial: (level, seed, opts) => {
    const rng = rngFor(seed);
    const subBassOk = opts?.subBassOk !== false;
    const program = opts?.program;
    const deck = (level <= 1 ? BANDS.filter((b) => b.coarse) : BANDS).filter(
      (b) => subBassOk || b.lo >= 60,
    );
    const idx = pickInt(rng, deck.length);
    const band = deck[idx];
    const gainMag = [12, 9, 6, 4][Math.min(level, 4) - 1];
    const gain = rng() < 0.6 ? gainMag : -gainMag;
    // Q sized to band width so the move fills the named region.
    const q = Math.max(0.7, band.c / (band.hi - band.lo));
    // Self-verify (like M2): after RMS re-matching, the declared band must
    // still be the biggest mover — a Bass cut on a fundamental-heavy harmonic
    // complex guts the signal and the re-match lifts every OTHER band more
    // than the target drops (caught by verify-ear-modules). Re-roll the
    // source; pink noise (energy in every octave) always passes.
    let src = eqSource(rng, 1.6, program);
    let fellBack = false;
    let dry = present(src);
    let wet = present(applyBiquad(src, peakEq(Math.min(band.c, 16000), gain, q)));
    for (let attempt = 0; attempt < 5; attempt++) {
      const deltas = deck.map((b) => {
        const oct = Math.log2(Math.min(b.hi, 20000) / b.lo);
        return Math.abs(bandDb(wet, Math.min(b.c, 16000), oct) - bandDb(dry, Math.min(b.c, 16000), oct));
      });
      const biggest = deltas.indexOf(Math.max(...deltas));
      if (biggest === idx && deltas[idx] >= gainMag * 0.3) break;
      fellBack = attempt >= 2;
      src = fellBack ? pinkNoise(1.6, rng) : eqSource(rng, 1.6, program);
      dry = present(src);
      wet = present(applyBiquad(src, peakEq(Math.min(band.c, 16000), gain, q)));
    }
    return {
      clips: [
        { label: 'A', buf: dry },
        { label: 'B', buf: wet },
      ],
      question: 'Which band changed from A to B?',
      answers: deck.map((b) => ({ label: b.label })),
      correct: idx,
      near:
        level <= 3
          ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < deck.length)
          : undefined,
      ordered: { low: 'too low', high: 'too high' }, // NEW COPY
      reveal:
        `${gain > 0 ? '+' : ''}${gain} dB in ${band.label} (${hzLabel(band.lo)}–${hzLabel(band.hi)}), centered near ${hzLabel(Math.min(band.c, 16000))}.` +
        (program && fellBack ? programFallbackNote(program) : ''),
      ...(program && !fellBack ? { source: program.name } : {}),
      seeIt: {
        kind: 'spectrum',
        clips: [0, 1],
        bands: deck.map((b) => ({ label: b.label, lo: b.lo, hi: b.hi })),
        highlightHz: band.c,
        caption: 'The changed region glows — match the name to the place on the axis.',
      },
    };
  },
};

// ————————————————————————— M4 · Noise & Waveform ——————————————————————————

type M4Kind = 'white' | 'pink' | 'brown' | 'sine' | 'square' | 'saw' | 'triangle';
const M4_ALL: M4Kind[] = ['white', 'pink', 'brown', 'sine', 'square', 'saw', 'triangle'];
const M4_LABEL: Record<M4Kind, string> = {
  white: 'White noise', pink: 'Pink noise', brown: 'Brown noise',
  sine: 'Sine wave', square: 'Square wave', saw: 'Sawtooth wave', triangle: 'Triangle wave',
};
const M4_TRUTH: Record<M4Kind, string> = {
  white: 'White noise — flat energy per Hz.',
  pink: 'Pink noise — −3 dB per octave, equal energy per octave.',
  brown: 'Brown noise — about −6 dB per octave, all rumble.',
  sine: 'Sine — one frequency and nothing else.',
  square: 'Square — odd harmonics, hollow and buzzy.',
  saw: 'Sawtooth — every harmonic, bright and brassy.',
  triangle: 'Triangle — odd harmonics falling fast, soft and flute-like.',
};

function m4Render(kind: M4Kind, rng: Rng, seconds: number): Mono {
  const f0 = 200 * Math.pow(4, rng()); // 200–800 Hz, fresh each trial
  switch (kind) {
    case 'white': return present(whiteNoise(seconds, rng));
    case 'pink': return present(pinkNoise(seconds, rng));
    case 'brown': return present(brownNoise(seconds, rng));
    case 'sine': return present(sine(f0, seconds));
    default: return present(classicWave(kind, f0, seconds));
  }
}

export const M4_NOISE: EarModule = {
  id: 'noise',
  num: '4',
  title: 'Noise & Waveform ID',
  blurb: 'White, pink and brown noise; sine, square, saw and triangle waves. Learn to tell all seven apart.',
  phones: 'any',
  playbackNote: 'You can still tell most of these sounds apart on small speakers, but brown noise loses its rumble there. Headphones at a low volume help.',
  // NEW COPY
  listenFor: 'Noise: is it mostly hiss (white), balanced (pink), or all rumble (brown)? Tones: is it pure (sine), hollow (square), buzzy (saw), or soft (triangle)?',
  levels: 3,
  levelNames: ['Noises vs tones, separated', 'All 7 mixed', 'Short clips + “which is pink?” pairs'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const seconds = level >= 3 ? 0.8 : 1.2;
    if (level >= 3 && rng() < 0.35) {
      // A/B "which is pink?" against its neighbours on the slope.
      const other = choice(rng, ['white', 'brown'] as const);
      const pinkFirst = rng() < 0.5;
      const order: M4Kind[] = pinkFirst ? ['pink', other] : [other, 'pink'];
      return {
        clips: order.map((k, i) => ({ label: 'AB'[i], buf: m4Render(k, rng, seconds) })),
        question: 'Which clip is pink noise?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: pinkFirst ? 0 : 1,
        reveal: `${M4_TRUTH.pink} The other clip was ${M4_LABEL[other].toLowerCase()}.`,
        seeIt: {
          kind: 'spectrum',
          clips: [0, 1],
          slopeGuides: true,
          caption: 'Flat = white, −3 dB/oct = pink, −6 dB/oct = brown. Read each trace against the dashed slope guides.', // NEW COPY
        },
      };
    }
    const deck: M4Kind[] =
      level <= 1
        ? rng() < 0.5
          ? ['white', 'pink', 'brown']
          : ['sine', 'square', 'saw', 'triangle']
        : M4_ALL;
    const idx = pickInt(rng, deck.length);
    const kind = deck[idx];
    return {
      clips: [{ label: '▶', buf: m4Render(kind, rng, seconds) }],
      question: 'What are you hearing?',
      answers: deck.map((k) => ({ label: M4_LABEL[k] })),
      correct: idx,
      reveal: M4_TRUTH[kind],
      seeIt: {
        kind: 'spectrum',
        clips: [0],
        slopeGuides: kind === 'white' || kind === 'pink' || kind === 'brown',
        caption:
          kind === 'white' || kind === 'pink' || kind === 'brown'
            ? 'Each noise color has its own slope: flat, −3 or −6 dB per octave. The dashed guides show all three, and the trace follows one of them.' // NEW COPY
            : 'Each peak is a harmonic. The number and strength of the harmonics give the wave its timbre (tone color).',
      },
    };
  },
};
