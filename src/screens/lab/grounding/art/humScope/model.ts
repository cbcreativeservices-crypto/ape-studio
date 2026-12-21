/**
 * Lesson 10 hum, buzz and interference — THE TECHNICAL TRUTH (charter §2
 * layer 1). Pure, zero React / React Native: the node tests import it.
 *
 * The signals and spectra come from the engine (engine/hum.ts: synthesized
 * signatures, a 1 s buffer at 48 kHz, a 48 000-point FFT → 1 Hz bins). This
 * file holds what the page and drawing say about them: the start state, the
 * short names on the keys, the written peak list (the accessible equivalent
 * of the spectrum) and which KEY lines are in the picture.
 */
import { SOUND_IDS, fmtHz, humRecipe, type AB, type PeakKind, type RecipePeak, type Region, type SoundId } from '../../engine/hum.ts';

export { SOUND_IDS };
export type { AB, Region, SoundId };

/** The page opens on the clean program, the 60 Hz region and B (the noise
 *  added), so the first sound picked shows at once and no step of the walk
 *  is already done (power-line hum, 50 Hz, buzz, ripple, room hum). */
export const START = { sound: 'clean' as SoundId, region: 60 as Region, ab: 'b' as AB } as const;

/** The SOUND key's short value (the full name is read aloud). */
export const SOUND_SHORT: Readonly<Record<SoundId, string>> = {
  clean: 'CLEAN',
  mains_hum: 'HUM',
  ripple: 'RIPPLE',
  buzz: 'BUZZ',
  whine: 'WHINE',
  crackle: 'CRACKLE',
  rf: 'RADIO',
  hiss: 'HISS',
  transformer_acoustic: 'ROOM HUM',
};

const KIND_WORD: Readonly<Record<PeakKind, string>> = {
  power: 'power-line peak',
  ripple: 'ripple peak',
  double: 'twice the power-line frequency',
  harmonic: 'harmonic',
  tone: 'narrow tone',
  burst: 'burst-rate peak',
};

/** The written peak list for a state: one line per peak (the main one
 *  first), or the broadband / none line. Never a diagnosis. */
export function peakList(sound: SoundId, region: Region, ab: AB): string[] {
  if (ab === 'a') return ['A is the clean program alone: no noise added, no steady peak at 50, 60, 100 or 120 Hz.'];
  const r = humRecipe(sound, region);
  if (r.broadband) return [r.intermittent ? 'No single peak: brief wide bursts spread across the whole range.' : 'No single peak: energy spread across the whole range.'];
  if (!r.peaks.length) return ['No steady peak at 50, 60, 100 or 120 Hz: the program’s own notes sit at 440 Hz and up.'];
  const lines: string[] = [];
  const main = r.main;
  if (main) lines.push(`${fmtHz(main.hz)} · ${KIND_WORD[main.kind]} (the main peak)`);
  const rest = r.peaks.filter((p) => p !== main);
  const listed = rest.slice(0, 4);
  for (const p of listed) lines.push(`${fmtHz(p.hz)} · ${KIND_WORD[p.kind]}${p.minor ? ' (small)' : ''}`);
  if (rest.length > listed.length) lines.push(`…and more ${rest[0].kind === 'burst' ? 'multiples' : 'harmonics'} above, every ${fmtHz(r.peaks[1].hz - r.peaks[0].hz).replace('≈ ', '')}`);
  return lines;
}

/** The peaks labeled in the drawing (the non-minor ones, the first three in
 *  each panel). */
export function labeledPeaks(sound: SoundId, region: Region, ab: AB): RecipePeak[] {
  if (ab === 'a') return [];
  return humRecipe(sound, region).peaks.filter((p) => !p.minor).slice(0, 3);
}

/* ── the drawing's KEY: exactly the lesson's figure.key, in its order ─────── */

export type KeySymbol = 'waveform' | 'spectrum' | 'region' | 'power' | 'ripple' | 'harmonic' | 'broadband' | 'tone' | 'ab';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['waveform', 'spectrum', 'region', 'power', 'ripple', 'harmonic', 'broadband', 'tone', 'ab'];

export function keyHere(sym: KeySymbol, sound: SoundId, region: Region, ab: AB): boolean {
  if (sym === 'waveform' || sym === 'spectrum' || sym === 'region' || sym === 'ab') return true;
  if (ab === 'a') return false;
  const r = humRecipe(sound, region);
  if (sym === 'broadband') return r.broadband;
  if (sym === 'power') return r.peaks.some((p) => p.kind === 'power');
  if (sym === 'ripple') return r.peaks.some((p) => p.kind === 'ripple');
  // the white triangle over the switching whine (owner answer R11, 2026-12-20)
  if (sym === 'tone') return r.peaks.some((p) => p.kind === 'tone');
  return r.peaks.filter((p) => p.kind === 'harmonic' || p.kind === 'burst').length >= 2;
}

export const SOURCES = {
  'spec.s13': 'Owner handoff spec §13: 50/60 Hz hum, 100/120 Hz ripple, buzz with harmonics, switching whine, crackle, radio bursts, hiss, acoustic transformer hum; 1 s window, ~1 Hz bins; synthesized, not recordings.',
  'engine': 'engine/hum.ts: program chord 440 / 554.37 / 659.26 Hz; whine 4.7 kHz ±12 Hz drift; radio artifact a 0.577 ms pulse at 216.7 Hz (a common phone-radio burst rate); fixed seeds.',
} as const;
