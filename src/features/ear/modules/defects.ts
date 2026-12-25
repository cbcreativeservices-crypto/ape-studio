/**
 * M5 — Audio Defect Recognition (Wave 4, spec §2): the twelve problems every
 * engineer must name on the first listen. Solo at L1–L2, buried under a
 * rendered program bed at L3–L4. Ground loop and RF are labeled
 * "(emulation)". All copy NEW COPY — owner review.
 */
import {
  SR, harmonicComplex, whiteNoise, hum, buzz, crackle, dropout,
  digitalGlitch, rfInterference, clip, normalizePeak, applyBiquad, highShelf,
  rmsDb, gainDb, type Mono,
} from '../earDsp';
import type { EarModule } from '../earTypes';
import { rngFor, pickInt, drumPattern, present, PEAK_CEILING, type Rng } from './common';

/** Program bed: chord pad + soft drum pulse — a rendered surrogate. */
function bed(rng: Rng): Mono {
  const drums = drumPattern(1, rng);
  const out = new Float32Array(drums.length);
  const chord = [220, 277.2, 329.6].map((f) => harmonicComplex(f, drums.length / SR, 0.8));
  for (let i = 0; i < out.length; i++) {
    out[i] = drums[i] * 0.45 + (chord[0][i] + chord[1][i] + chord[2][i]) * 0.14;
  }
  return out;
}

const silence = (seconds: number) => new Float32Array(Math.round(seconds * SR));

type Defect = {
  key: string;
  label: string;
  truth: string;
  /** Renders the defect SOLO (its own sound, or applied to a quiet pad). */
  solo: (rng: Rng) => Mono;
  /** Applies/adds the defect to a program bed at the given mix level. */
  onBed: (b: Mono, rng: Rng, mixDb: number) => Mono;
  confusableWith?: string[];
  core?: boolean; // in the L1 six
};

/** The level every defect clip is presented at (dBFS RMS). */
const PRESENT_DB = -20;

const peakOf = (x: Mono): number => {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  return m;
};

/**
 * Add `sig` under `b` at mixDb relative to the bed's RMS.
 *
 * D41 #26: a sparse defect (a 1–3-sample click, a pop, crackle) set by its RMS
 * over the whole clip has a huge peak — +15…+19 dBFS once the mix is presented
 * at −20 dBFS. Capping the finished mix would turn the BED down with it, and a
 * quiet trial would give the answer away. So the defect's own gain is capped
 * here: after present() lifts the bed to −20 dBFS RMS, bed peak + defect peak
 * stays at or under −1 dBFS. The bed keeps its level; the click lands just
 * under full scale, where encodeWav used to clamp it anyway. The floor (a
 * quarter of the bed's peak) keeps a defect audible over an unusually peaky
 * bed; present()'s own ceiling is the safety net for that rare case.
 */
function addUnder(b: Mono, sig: Mono, mixDb: number): Mono {
  let g = Math.pow(10, (rmsDb(b) + mixDb - rmsDb(sig)) / 20);
  const toPresent = Math.pow(10, (PRESENT_DB - rmsDb(b)) / 20);
  const bedPeak = peakOf(b), sigPeak = peakOf(sig);
  if (sigPeak > 0) {
    const room = Math.max(PEAK_CEILING / toPresent - bedPeak, 0.25 * bedPeak);
    g = Math.min(g, room / sigPeak);
  }
  const out = Float32Array.from(b);
  for (let i = 0; i < out.length && i < sig.length; i++) out[i] += sig[i] * g;
  return out;
}

function groundLoop(seconds: number, mains: 50 | 60): Mono {
  // Rectified hum: dominant 2× mains + rich even harmonics (emulation).
  // a PURE line sine, rectified: twice the line frequency and only even harmonics, as the truth
  // line says (toddler P1 2026-12-01 — rectifying hum WITH its 2nd harmonic kept a strong 50/60 Hz).
  const h = hum(seconds, mains, 1);
  const out = new Float32Array(h.length);
  let mean = 0;
  for (let i = 0; i < h.length; i++) mean += Math.abs(h[i]);
  mean /= h.length;
  for (let i = 0; i < h.length; i++) out[i] = Math.abs(h[i]) - mean;
  return out;
}

function pop(rng: Rng): Mono {
  const out = silence(1.6);
  const at = Math.round((0.4 + rng() * 0.7) * SR);
  const f = 40 + rng() * 20;
  const len = Math.round(0.03 * SR);
  for (let i = 0; i < len; i++) out[at + i] = Math.sin((Math.PI * i) / len) * Math.sin((2 * Math.PI * f * i) / SR + Math.PI / 2) * 0.9;
  return out;
}

function click(rng: Rng): Mono {
  const out = silence(1.6);
  const at = Math.round((0.4 + rng() * 0.7) * SR);
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) out[at + i] = (rng() < 0.5 ? -1 : 1) * 0.9;
  return out;
}

/** `seconds`: the bed's length on a music bed (toddler P1 2026-12-01 — a fixed 1.6 s stopped dead
 *  under a 2.4 s bed, which sounded like a dropout). */
function hissSig(rng: Rng, seconds = 1.6): Mono {
  return applyBiquad(gainDb(whiteNoise(seconds, rng), -12), highShelf(3000, 4));
}

const mains = (rng: Rng): 50 | 60 => (rng() < 0.5 ? 50 : 60);

const DEFECTS: Defect[] = [
  {
    key: 'hum', label: 'Hum', core: true, confusableWith: ['ground'],
    truth: 'AC hum — 50/60 Hz with a couple of soft harmonics. Smooth and low.',
    solo: (rng) => hum(1.6, mains(rng), 3),
    onBed: (b, rng, mix) => addUnder(b, hum(b.length / SR, mains(rng), 3), mix),
  },
  {
    key: 'ground', label: 'Ground loop (emulation)', confusableWith: ['hum'],
    truth: 'Ground-loop buzz (emulation) — this drill uses power-supply buzz at twice the line frequency (100/120 Hz) with even harmonics, so you can tell it from hum. Real loops vary; many hum at the power-line frequency (50/60 Hz) itself.',
    solo: (rng) => groundLoop(1.6, mains(rng)),
    onBed: (b, rng, mix) => addUnder(b, groundLoop(b.length / SR, mains(rng)), mix),
  },
  {
    key: 'buzz', label: 'Buzz',
    truth: 'Buzz — the same power-line frequency as hum, but with sixty harmonics, so its energy reaches up to 3 kHz (50 Hz power) or 3.6 kHz (60 Hz power). It sounds edgy where hum is smooth.',
    solo: (rng) => buzz(1.6, mains(rng)),
    onBed: (b, rng, mix) => addUnder(b, buzz(b.length / SR, mains(rng)), mix),
  },
  {
    key: 'hiss', label: 'Hiss', core: true,
    truth: 'Hiss — noise across all frequencies with a gentle lift in the highs. A noise floor often sounds like this.',
    solo: (rng) => hissSig(rng),
    onBed: (b, rng, mix) => addUnder(b, hissSig(rng, b.length / SR), mix),
  },
  {
    key: 'crackle', label: 'Crackle', confusableWith: ['click'],
    truth: 'Crackle — a steady rain of small random impulses (a dirty volume pot, a dying cable).',
    solo: (rng) => crackle(silence(1.6), rng, 0.0004, 0.8),
    onBed: (b, rng, mix) => addUnder(b, crackle(silence(b.length / SR), rng, 0.0004, 0.8), mix),
  },
  {
    key: 'pop', label: 'Pop',
    truth: 'Pop — one low thump, about 30 ms long, at 40–60 Hz. Think of a plosive (a puff of breath on the mic), or a cable plugged in while the system is live.',
    solo: pop,
    onBed: (b, rng, mix) => addUnder(b, pop(rng), mix + 10),
  },
  {
    key: 'click', label: 'Click', core: true, confusableWith: ['crackle'],
    truth: 'Click — a single click across all frequencies, a couple of samples long, like a bad edit or a timing glitch.',
    solo: click,
    onBed: (b, rng, mix) => addUnder(b, click(rng), mix + 10),
  },
  {
    key: 'distortion', label: 'Distortion', core: true, confusableWith: ['clipping'],
    truth: 'Soft-saturation distortion of the music itself — the added harmonics thicken everything.',
    solo: (rng) => clip(normalizePeak(bed(rng)), 'soft', 6 + rng() * 12),
    onBed: (b, rng) => clip(normalizePeak(b), 'soft', 6 + rng() * 12),
  },
  {
    key: 'clipping', label: 'Clipping', core: true, confusableWith: ['distortion'],
    truth: 'Hard clipping — the peaks hit a ceiling and are cut off flat. It sounds harsher than saturation.',
    solo: (rng) => clip(normalizePeak(bed(rng)), 'hard', 5),
    onBed: (b) => clip(normalizePeak(b), 'hard', 5),
  },
  {
    key: 'dropout', label: 'Dropout', core: true,
    truth: 'A moment of the music is missing — 80–300 ms of silence with fast fades.',
    solo: (rng) => dropout(bed(rng), 0.6 + rng() * 0.8, 80 + rng() * 220),
    onBed: (b, rng) => dropout(b, 0.6 + rng() * 0.8, 80 + rng() * 220),
  },
  {
    key: 'glitch', label: 'Digital glitch',
    truth: 'Buffer stutter — short slices of the audio get stuck and repeat.',
    solo: (rng) => digitalGlitch(bed(rng), rng, 3),
    onBed: (b, rng) => digitalGlitch(b, rng, 3),
  },
  {
    key: 'rf', label: 'RF interference (emulation)',
    truth: 'RF pickup (emulation) — a buzz that pulses on and off as radio bursts leak into the audio, like an old GSM cell phone near a cable.',
    solo: (rng) => rfInterference(silence(1.6), rng),
    onBed: (b, rng, mix) => addUnder(b, rfInterference(silence(b.length / SR), rng), mix + 6),
  },
];

export const M5_DEFECTS: EarModule = {
  id: 'defect',
  num: '5',
  title: 'Audio Defect Recognition',
  blurb: 'Hum, buzz, hiss, crackle, clicks, clipping, dropouts — name the problem on the first listen.',
  phones: 'any',
  playbackNote: 'The low fundamental of hum is weak on phone speakers. You hear the hum mostly through its harmonics.',
  // NEW COPY
  listenFor: 'First, is it steady (hum, buzz, hiss) or one-off (click, pop, dropout)? Then judge how rough it is: smooth like hum, or edgy like buzz.',
  levels: 4,
  levelNames: ['Six common defects, solo', 'All twelve, solo', 'Under a music bed', 'Buried in the music'],
  makeTrial: (level, seed) => {
    const rng = rngFor(seed);
    const deck = level <= 1 ? DEFECTS.filter((d) => d.core) : DEFECTS;
    const idx = pickInt(rng, deck.length);
    const d = deck[idx];
    // −20 dBFS RMS, but never past −1 dBFS peak: a lone click or a sparse
    // crackle would otherwise be raised far over full scale and clamp (D41 #26).
    // At L3–L4 addUnder() already keeps the defect's peak in range, so this
    // ceiling is only a safety net there and must not turn the bed down.
    const buf =
      level <= 2
        ? present(d.solo(rng), PRESENT_DB, 8, PEAK_CEILING)
        : present(d.onBed(bed(rng), rng, level === 3 ? -20 : -32), PRESENT_DB, 8, PEAK_CEILING);
    const near =
      level <= 2 && d.confusableWith
        ? d.confusableWith.map((k) => deck.findIndex((x) => x.key === k)).filter((i) => i >= 0)
        : undefined;
    const tonal = ['hum', 'ground', 'buzz', 'hiss', 'rf', 'distortion', 'clipping'].includes(d.key);
    return {
      clips: [{ label: '▶', buf }],
      question: level <= 2 ? 'What problem do you hear?' : 'What problem is hiding in the music?',
      answers: deck.map((x) => ({ label: x.label })),
      correct: idx,
      near: near && near.length ? near : undefined,
      reveal: `${d.truth}${level >= 3 ? ' (The music bed is a stand-in made by the app.)' : ''}`,
      seeIt: tonal
        ? {
            kind: 'spectrum',
            clips: [0],
            caption: 'Steady defects leave a pattern you can see: power-line harmonics, a tilted noise floor, or extra harmonics from distortion.',
          }
        : {
            kind: 'wave',
            clips: [0],
            caption: 'Defects like this one show in the shape of the wave over time: look for spikes, stutters or holes.',
          },
    };
  },
};
