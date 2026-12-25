/**
 * Dynamics-family ear modules — Wave 2 (spec §2 M7/M10/M14):
 *   M7 Loudness Recognition · M10 Compression Recognition ·
 *   M14 Clipping Recognition.
 *
 * Shared source: the rendered drum-pattern surrogate (common.drumPattern) —
 * labeled a surrogate in copy; real loops are a marked V2.
 * All copy is NEW COPY — owner review.
 */
import {
  pinkNoise, harmonicComplex, normalizeRms, fadeEdges, gainDb, compress, clip,
  type Mono,
} from '../earDsp';
import type { EarModule, EarTrial } from '../earTypes';
import { rngFor, pickInt, choice, drumPattern, p99, present, presentMatched, presentFixed, type Rng } from './common';

// ————————————————————————————— M7 · Loudness ——————————————————————————————

/** THE module exempt from loudness matching — level difference IS the lesson. */
const M7_STEPS = [6, 3, 2, 1]; // dB per level
const M7_CHIPS = [1, 2, 3, 6];

function m7Source(rng: Rng): Mono {
  const src =
    rng() < 0.5 ? pinkNoise(1.2, rng) : harmonicComplex(110 * Math.pow(2, rng()), 1.2, 1);
  // −23 dBFS base leaves headroom for base jitter + the up-to-6 dB step.
  return fadeEdges(normalizeRms(src, -23));
}

export const M7_LOUDNESS: EarModule = {
  id: 'loudness',
  num: '7',
  title: 'Loudness Recognition',
  blurb: 'The same sound at two levels — which is louder, and by about how much?',
  phones: 'any',
  // Plain words (owner 2026-11-15, D62 ET-03): was "any transducer".
  playbackNote: 'Level differences come through on any speaker or headphones.',
  // NEW COPY
  listenFor: 'Trust your first impression of which clip is louder. Then judge the size: a 6 dB step is obvious, and a 1 dB step leaves you unsure.',
  levels: 4,
  levelNames: ['6 dB steps', '3 dB steps', '2 dB steps', '1 dB steps — “how much?” trials use 1–6 dB'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    // The magnitude question draws from every step unlocked so far (L2: 6 or
    // 3 · L3: 6/3/2 · L4: all four) — a fixed per-level delta made "by how
    // much?" answerable from the level badge alone. L1 has one step, so it
    // asks direction only.
    const askMagnitude = level >= 2 && rng() < 0.4;
    const delta = askMagnitude ? choice(rng, M7_STEPS.slice(0, Math.min(level, 4))) : M7_STEPS[Math.min(level, 4) - 1];
    const src = m7Source(rng);
    const base = (rng() - 0.5) * 4; // ±2 dB anti-anchoring jitter
    const firstLouder = rng() < 0.5;
    const a = gainDb(src, base + (firstLouder ? delta : 0));
    const b = gainDb(src, base + (firstLouder ? 0 : delta));
    const bars = [
      { label: 'A', db: firstLouder ? 0 : -delta },
      { label: 'B', db: firstLouder ? -delta : 0 },
    ];
    const reveal = `${firstLouder ? 'A' : 'B'} is ${delta} dB louder. It is the same clip with more gain. The dB number compares A with B; it is not a calibrated level.`;
    if (askMagnitude) {
      const idx = M7_CHIPS.indexOf(delta);
      return {
        clips: [
          { label: 'A', buf: a },
          { label: 'B', buf: b },
        ],
        question: 'By about how much do A and B differ?',
        answers: M7_CHIPS.map((s) => ({ label: `${s} dB` })),
        correct: idx,
        near: delta >= 3 ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < M7_CHIPS.length) : undefined,
        ordered: { low: 'too small', high: 'too big' }, // NEW COPY
        reveal,
        seeIt: {
          kind: 'levels',
          bars,
          caption: `This is the ${delta} dB difference you just judged. Listeners often feel a change like this but can’t put a number on it.`,
        },
      };
    }
    return {
      clips: [
        { label: 'A', buf: a },
        { label: 'B', buf: b },
      ],
      question: 'Which is louder?',
      answers: [{ label: 'A is louder' }, { label: 'B is louder' }],
      correct: firstLouder ? 0 : 1,
      reveal,
      seeIt: {
        kind: 'levels',
        bars,
        caption: `Two identical clips, ${delta} dB apart. The just-noticeable difference (JND) for broadband level is roughly 0.5–1 dB.`,
      },
    };
  },
};

// ————————————————————————— M10 · Compression ——————————————————————————————

type CompSetting = { key: string; label: string; truth: string; apply?: (x: Mono) => Mono };
const COMP: CompSetting[] = [
  { key: 'none', label: 'None', truth: 'No compression — each hit keeps its natural shape: a click, a full body, then a quick fade.' },
  {
    key: 'light', label: 'Light', truth: 'Light: 2:1 above −18 dBFS, 30 ms attack, 200 ms release — nearly transparent, so it is hard to hear.',
    apply: (x) => compress(x, 2, -18, 30, 200),
  },
  {
    key: 'moderate', label: 'Moderate', truth: 'Moderate: 4:1 above −24 dBFS, 10 ms attack, 150 ms release — each hit’s body is held down and its ring-out comes up, while the first click still gets through.',
    apply: (x) => compress(x, 4, -24, 10, 150),
  },
  {
    key: 'heavy', label: 'Heavy', truth: 'Heavy: 8:1 above −30 dBFS, 5 ms attack, 100 ms release — the body of every hit is held right down, its ring-out comes up close behind, and only the first click snaps out ahead.',
    apply: (x) => compress(x, 8, -30, 5, 100),
  },
  {
    key: 'pumping', label: 'Pumping', truth: 'Pumping: 10:1 above −35 dBFS, 1 ms attack, 400 ms release — the 1 ms attack grabs each hit almost at once, and the slow release lets the level climb back up while each hit rings out.',
    apply: (x) => compress(x, 10, -35, 1, 400),
  },
];

/**
 * D41 J1. Squashing a hit lets its first few ms through and then holds the
 * body down, so at −20 dBFS RMS a heavy render peaks near 4× full scale
 * (moderate ~2×, pumping ~1.3×) and encodeWav clamped it.
 *  • A/B (L1, L4): the pair is a matched set — one shared gain, still
 *    loudness-matched, under −1 dBFS: about −31…−34 dBFS RMS for none vs
 *    heavy; none vs light still plays at −20.
 *  • One clip (L2–L3): a FIXED level, the same for every answer, so loudness
 *    never tells the setting and only the played clip is rendered.
 *    Derived offline 2026-11-01: 300 random drum loops, every setting
 *    presented at −20 dBFS RMS; worst peak 4.15× (heavy), so −33.4 is the
 *    highest RMS that keeps every answer at or under −1 dBFS; the constant
 *    sits 1.1 dB under it. presentFixed's ceiling stays on as a guard that only
 *    ever turns DOWN; the tests show it never fires.
 */
const M10_ONE_CLIP_DB = -34.5;

function m10Pair(setting: CompSetting, rng: Rng): Mono[] {
  const dry = drumPattern(2, rng);
  return presentMatched([dry, setting.apply ? setting.apply(dry) : dry]);
}

function m10One(setting: CompSetting, rng: Rng): Mono {
  const dry = drumPattern(2, rng);
  return presentFixed(setting.apply ? setting.apply(dry) : dry, M10_ONE_CLIP_DB);
}

export const M10_COMPRESSION: EarModule = {
  id: 'compression',
  num: '10',
  title: 'Compression Recognition',
  blurb: 'None, light, moderate, heavy, pumping — hear how the shape of each hit changes, not its level.',
  phones: 'recommended',
  playbackNote: 'A drum pattern made by the app; headphones help on the light settings. Levels 1–3 play quieter so no hit ever clips.',
  // NEW COPY
  // What the renders really do (measured 2026-12-02, owner ruling: copy matches the audio): the
  // first click gets past the attack, the body is held down, the ring-out comes up — spikier, not flatter.
  listenFor: 'Same loudness, different shape: listen to each hit. More compression lets its first click snap out, holds its body down and lets its ring-out last longer.',
  levels: 4,
  levelNames: ['None vs heavy', 'None / moderate / heavy', 'All five', 'None vs light — the hard one'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    if (level === 1 || level >= 4) {
      // AB: which is compressed? L1 uses heavy (obvious), L4 light (subtle).
      const setting = COMP[level === 1 ? 3 : 1];
      const [dry, out] = m10Pair(setting, rng);
      const compFirst = rng() < 0.5;
      return {
        clips: [
          { label: 'A', buf: compFirst ? out : dry },
          { label: 'B', buf: compFirst ? dry : out },
        ],
        question: 'Which clip is compressed?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: compFirst ? 0 : 1,
        reveal: `${setting.truth} Both clips are matched in loudness, so listen to the shape of each hit (its envelope), not the volume.`,
        seeIt: {
          kind: 'wave',
          clips: [0, 1],
          caption: 'Peak envelopes, one lane each. The compressed lane shows a tall, thin spike at the start of each hit (the click gets through before the compressor reacts), then a lower body and a longer tail.',
        },
      };
    }
    const deck = level === 2 ? [COMP[0], COMP[2], COMP[3]] : COMP;
    const idx = pickInt(rng, deck.length);
    const setting = deck[idx];
    const out = m10One(setting, rng);
    return {
      clips: [{ label: '▶', buf: out }],
      question: 'Which compression setting is this?',
      answers: deck.map((s) => ({ label: s.label })),
      correct: idx,
      // Spec: adjacent intensity = half credit at L2–L3; pumping and "none"
      // are categories, not intensities, so they never earn or give near.
      near:
        level <= 3 && setting.key !== 'pumping' && setting.key !== 'none'
          ? [idx - 1, idx + 1].filter((i) => i >= 0 && i < deck.length && deck[i].key !== 'pumping' && deck[i].key !== 'none')
          : undefined,
      ordered: { low: 'too light', high: 'too heavy' }, // NEW COPY
      reveal: `${setting.truth} Every setting plays at the same loudness, so only the shape of each hit (its envelope) gives it away.`,
      seeIt: {
        kind: 'wave',
        clips: [0],
        caption: 'The peak envelope: a tall, thin spike on a lower, longer hit means more compression.',
      },
    };
  },
};

// ————————————————————————————— M14 · Clipping —————————————————————————————

type ClipSeverity = { key: string; label: string; drop: number; truth: string };
const SEVERITIES: ClipSeverity[] = [
  { key: 'clean', label: 'Clean', drop: 0, truth: 'Clean — no samples flattened.' },
  { key: 'mild', label: 'Mild', drop: 1, truth: 'Mild: hard clipping cuts 1 dB into the peaks, so only the very tips of the hits are flattened.' },
  { key: 'moderate', label: 'Moderate', drop: 4, truth: 'Moderate: 4 dB into the peaks — an audible crunch on every hit.' },
  { key: 'severe', label: 'Severe', drop: 10, truth: 'Severe: 10 dB into the peaks — an obvious, buzzing distortion on every hit.' },
];

function m14Render(sev: ClipSeverity, rng: Rng): Mono {
  const src = drumPattern(2, rng);
  if (sev.drop === 0) return present(src);
  // Clip threshold sits `drop` dB below the 99th-percentile peak: scale so
  // p99 = full scale, then drive by `drop` into the hard ceiling. clip()
  // RMS-matches after (else this would be a loudness test).
  const scaled = gainDb(src, -20 * Math.log10(p99(src)));
  return present(clip(scaled, 'hard', sev.drop));
}

export const M14_CLIPPING: EarModule = {
  id: 'clipping',
  num: '14',
  title: 'Clipping Recognition',
  blurb: 'Clean, mild, moderate, severe — catch flattened peaks before the client does.',
  phones: 'any',
  playbackNote: 'Phone-speaker distortion can mask mild clipping.',
  // NEW COPY
  listenFor: 'Clipping adds crunch or buzz on the loudest hits only — the softer material between hits stays clean.',
  levels: 4,
  levelNames: ['Clean vs severe', 'Clean / moderate / severe', 'All four severities', 'Mild only: which one is X?'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    if (level === 1) {
      const clipped = m14Render(SEVERITIES[3], rng);
      const clean = m14Render(SEVERITIES[0], rng);
      const clippedFirst = rng() < 0.5;
      return {
        clips: [
          { label: 'A', buf: clippedFirst ? clipped : clean },
          { label: 'B', buf: clippedFirst ? clean : clipped },
        ],
        question: 'Which clip is clipped?',
        answers: [{ label: 'A' }, { label: 'B' }],
        correct: clippedFirst ? 0 : 1,
        reveal: `${SEVERITIES[3].truth} Both clips are matched in loudness, so listen for the buzz, not the volume.`,
        seeIt: {
          kind: 'spectrum',
          clips: [0, 1],
          caption: 'Hard clipping adds new frequencies across the spectrum. They are easiest to see at the high end.',
        },
      };
    }
    if (level >= 4) {
      // ABX on mild — the pro-level discrimination test.
      const clean = m14Render(SEVERITIES[0], rng);
      const mild = m14Render(SEVERITIES[1], rng);
      const xIsA = rng() < 0.5;
      const aIsClean = rng() < 0.5;
      const a = aIsClean ? clean : mild;
      const b = aIsClean ? mild : clean;
      return {
        clips: [
          { label: 'A', buf: a },
          { label: 'B', buf: b },
          { label: 'X', buf: xIsA ? a : b },
        ],
        question: 'X is a copy of one of them. Which?',
        answers: [{ label: 'X is A' }, { label: 'X is B' }],
        correct: xIsA ? 0 : 1,
        reveal: `${aIsClean ? 'A' : 'B'} was clean, ${aIsClean ? 'B' : 'A'} was mildly clipped. ${SEVERITIES[1].truth}`,
        seeIt: {
          kind: 'wave',
          clips: [0, 1],
          caption: 'Only the tips of the tallest peaks differ. That small difference is what you are learning to hear.',
        },
      };
    }
    const deck = level === 2 ? [SEVERITIES[0], SEVERITIES[2], SEVERITIES[3]] : SEVERITIES;
    const idx = pickInt(rng, deck.length);
    const sev = deck[idx];
    return {
      clips: [{ label: '▶', buf: m14Render(sev, rng) }],
      question: 'How clipped is this?',
      answers: deck.map((s) => ({ label: s.label })),
      correct: idx,
      // Adjacent severity = half credit (spec: L2; kept through L3). "Clean"
      // is never a near miss — calling clipped audio clean is the real error.
      near: idx > 0 ? [idx - 1, idx + 1].filter((i) => i > 0 && i < deck.length) : undefined,
      ordered: { low: 'too mild', high: 'too severe' }, // NEW COPY
      reveal: `${sev.truth} Every version plays at the same loudness.`,
      seeIt: {
        kind: 'wave',
        clips: [0],
        caption: 'Watch the peaks: clipping flattens the tallest hits into a hard ceiling.',
      },
    };
  },
};
