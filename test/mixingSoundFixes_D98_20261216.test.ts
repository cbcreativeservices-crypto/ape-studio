/**
 * D98 sound fixes (owner rulings 2026-12-16 on the text review's held items
 * 01-2, 01-6, 02-8, 02-9): in all four the owner KEPT his sentence and asked
 * for the SOUND to be fixed so the sentence is true. Each fix is proven here
 * by measurement on the real renderer, at the page's own settings (the page
 * source is pinned beside the numbers, so a settings edit cannot drift from
 * what is measured).
 *
 *  1 · Beginning p4 — "B is the SAME mix, 3 dB louder — nothing else changed."
 *      MIX A plays at −3 dB and MIX B at 0 dB: neither clips, and B is A × 3 dB
 *      sample for sample.
 *  2 · Beginning p9 — "Fast attack clamps the front of the hit, so the crack is
 *      flattened." The FAST ATTACK render no longer lifts a first-instant spike
 *      above the dry hit (look-ahead), and the hit's decay is flattened.
 *  3 · Advanced p6 — "The insert crush flattens it; the parallel blend keeps
 *      the dry peaks on top." INSERT COMP's crest reads lower than the dry kit
 *      and it peaks below 0 dBFS; PARALLEL stays close to the dry kit.
 *  4 · Advanced p7 (and Beginning p8, Advanced p19) — the lead now has energy
 *      at 2–4 kHz, so the 2.6 kHz moves act on something that is there.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { SR, applyBiquad, peakEq } from '../src/features/ear/earDsp.ts';
import { BEAT_S, BARS, matchGainDb, renderMix, sessionStems, type MixSettings, type RenderedMix } from '../src/screens/lab/mixing/audio/mixAudio.ts';
import { STORED_P4_LEVELS } from '../src/screens/lab/mixing/storedLevels.ts';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const MX = 'src/screens/lab/mixing';
const dB = (v: number) => 20 * Math.log10(Math.max(v, 1e-12));
const peakIn = (x: Float32Array, a: number, b: number) => {
  let p = 0;
  for (let i = Math.max(0, a); i < Math.min(x.length, b); i++) p = Math.max(p, Math.abs(x[i]));
  return dB(p);
};
const crest = (m: RenderedMix) => m.peakDb - m.rmsDb;
/** The lab's own level-match (kit.tsx renderAll): probe render, then re-render at the matched trim. */
const matched = (ref: RenderedMix, s: MixSettings) => renderMix(s, matchGainDb(ref, renderMix(s)));

// ── 1 · Beginning page 4 ─────────────────────────────────────────────────────

describe('D98 · 01-2 Beginning p4: MIX A at −3 dB, MIX B at 0 dB — the same mix, 3 dB apart, neither clips', () => {
  it('the page plays A at −3 dB, B at 0 dB, and B MATCHED is B pulled back to A', () => {
    const p = read(`${MX}/pagesA.tsx`);
    assert.match(p, /\{ id: 'a', label: 'MIX A', settings: \{\}, masterDb: -3 \},/);
    assert.match(p, /\{ id: 'b', label: 'MIX B', settings: \{\} \},/);
    assert.match(p, /\{ id: 'c', label: 'B, MATCHED', settings: \{\}, matchTo: 'a' \},/);
  });
  const a = renderMix({}, -3);
  const b = renderMix({}, 0);
  it('both peak at or below 0 dBFS (B used to peak at +2.0 dBFS and clip)', () => {
    assert.ok(a.peakDb <= 0, `A peak ${a.peakDb.toFixed(2)} dBFS`);
    assert.ok(b.peakDb <= 0, `B peak ${b.peakDb.toFixed(2)} dBFS`);
    for (const ch of [b.stereo.l, b.stereo.r]) for (let i = 0; i < ch.length; i++) assert.ok(Math.abs(ch[i]) < 1, 'no sample of B reaches full scale');
  });
  it('B is 3 dB louder by RMS, and nothing else changed: B = A × 10^(3/20), sample for sample', () => {
    assert.ok(Math.abs(b.rmsDb - a.rmsDb - 3) < 0.01, `RMS apart ${(b.rmsDb - a.rmsDb).toFixed(3)} dB`);
    const g = Math.pow(10, 3 / 20);
    let worst = 0;
    for (let i = 0; i < a.stereo.l.length; i++) worst = Math.max(worst, Math.abs(b.stereo.l[i] - a.stereo.l[i] * g), Math.abs(b.stereo.r[i] - a.stereo.r[i] * g));
    assert.ok(worst < 1e-5, `largest difference ${worst}`);
  });
  it('the stored sound-off bars are these two renders (to 0.1 dB)', () => {
    const r = (x: number) => Math.round(x * 10) / 10;
    assert.deepEqual(STORED_P4_LEVELS.a, { peakDb: r(a.peakDb), rmsDb: r(a.rmsDb) });
    assert.deepEqual(STORED_P4_LEVELS.b, { peakDb: r(b.peakDb), rmsDb: r(b.rmsDb) });
    assert.ok(STORED_P4_LEVELS.b.peakDb <= 0);
  });
});

// ── 2 · Beginning page 9 ─────────────────────────────────────────────────────

const SNARE_ONLY: MixSettings = { kick: { mute: true }, perc: { mute: true }, bass: { mute: true }, gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true } };
const FAST = { thresholdDb: -30, ratio: 6, attackMs: 0.4, releaseMs: 90, lookaheadMs: 2 };
const SLOW = { thresholdDb: -30, ratio: 6, attackMs: 30, releaseMs: 90, lookaheadMs: 2 };

describe('D98 · 01-6 Beginning p9: FAST ATTACK clamps the front — no first-instant spike above the dry hit', () => {
  it('the page renders FAST and SLOW with the same look-ahead (so only ATTACK differs: 0.4 ms against 30 ms)', () => {
    const p = read(`${MX}/pagesC.tsx`);
    assert.match(p, /label: 'FAST ATTACK', settings: \{ \.\.\.SNARE_ONLY, snare: \{ comp: \{ thresholdDb: -30, ratio: 6, attackMs: 0\.4, releaseMs: 90, lookaheadMs: 2 \} \} \}, matchTo: 'dry' \}/);
    assert.match(p, /label: 'SLOW ATTACK', settings: \{ \.\.\.SNARE_ONLY, snare: \{ comp: \{ thresholdDb: -30, ratio: 6, attackMs: 30, releaseMs: 90, lookaheadMs: 2 \} \} \}, matchTo: 'dry' \}/);
  });
  it('the drawing draws the gain the renderer applies (the look-ahead detector when the page sets one)', () => {
    const art = read(`${MX}/begArt.tsx`);
    assert.match(art, /const g = c\.lookaheadMs \? lookaheadGainDb\(snare, c\.ratio, c\.thresholdDb, c\.attackMs, c\.releaseMs, c\.lookaheadMs\) : keyedGainDb\(/);
    assert.match(read(`${MX}/audio/mixAudio.ts`), /const g = lookaheadGainDb\(x, ratio, thresholdDb, attackMs, releaseMs, lookaheadMs\);/);
  });

  const dry = renderMix(SNARE_ONLY);
  const fast = matched(dry, { ...SNARE_ONLY, snare: { comp: FAST } });
  const slow = matched(dry, { ...SNARE_ONLY, snare: { comp: SLOW } });
  const stem = sessionStems().snare;
  // Every snare hit of the loop: beats 2 and 4 of each bar.
  const onsets: number[] = [];
  for (let bar = 0; bar < BARS; bar++) for (const beat of [1, 3]) {
    let i = Math.round((bar * 4 + beat) * BEAT_S * SR);
    while (Math.abs(stem[i]) < 1e-4) i++;
    onsets.push(i);
  }
  const ms = (t: number) => Math.round((t * SR) / 1000);

  it('control: WITHOUT look-ahead the 0.4 ms attack lifted a first-instant spike far above the dry hit (the reviewer’s finding)', () => {
    const old = matched(dry, { ...SNARE_ONLY, snare: { comp: { thresholdDb: -30, ratio: 6, attackMs: 0.4, releaseMs: 90 } } });
    const on = onsets[0];
    assert.ok(peakIn(old.stereo.l, on, on + ms(0.25)) - peakIn(dry.stereo.l, on, on + ms(30)) > 6);
  });
  it('on every hit, the FAST render’s first 0.25 ms and its whole hit stay at or below the dry hit’s peak', () => {
    for (const on of onsets) {
      const dryPeak = peakIn(dry.stereo.l, on, on + ms(150));
      const first = peakIn(fast.stereo.l, on, on + ms(0.25));
      const whole = peakIn(fast.stereo.l, on - ms(5), on + ms(150));
      assert.ok(first <= dryPeak, `hit at ${on}: first 0.25 ms ${first.toFixed(2)} > dry peak ${dryPeak.toFixed(2)}`);
      assert.ok(whole <= dryPeak, `hit at ${on}: fast peak ${whole.toFixed(2)} > dry peak ${dryPeak.toFixed(2)}`);
    }
    assert.ok(fast.peakDb <= dry.peakDb, `loop peaks: fast ${fast.peakDb.toFixed(2)}, dry ${dry.peakDb.toFixed(2)}`);
  });
  it('the crack is flattened: from the front to 90–100 ms the FAST hit falls at least 5 dB less than the dry hit; SLOW lets the crack through above the dry front', () => {
    for (const on of onsets) {
      const fall = (m: RenderedMix) => peakIn(m.stereo.l, on, on + ms(10)) - peakIn(m.stereo.l, on + ms(90), on + ms(100));
      assert.ok(fall(dry) - fall(fast) >= 5, `hit at ${on}: dry falls ${fall(dry).toFixed(1)} dB, fast ${fall(fast).toFixed(1)} dB`);
      assert.ok(peakIn(slow.stereo.l, on, on + ms(5)) > peakIn(dry.stereo.l, on, on + ms(5)) + 1, `hit at ${on}: slow front`);
    }
  });
  it('all three stay level-matched', () => {
    assert.ok(Math.abs(fast.rmsDb - dry.rmsDb) < 0.1 && Math.abs(slow.rmsDb - dry.rmsDb) < 0.1);
  });
});

// ── 3 · Advanced page 6 ──────────────────────────────────────────────────────

const DRUMS_ONLY: MixSettings = { bass: { mute: true }, gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true } };
const CRUSH = { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, lookaheadMs: 10 };
const PAR = { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, parallelBlendDb: -6, lookaheadMs: 10 };

describe('D98 · 02-8 Advanced p6: the insert crush lowers the crest; the parallel blend keeps the dry peaks on top', () => {
  it('the page crushes kick, snare and perc at −30 dB, 8:1, 1 ms, 90 ms with a 10 ms look-ahead, insert and parallel alike', () => {
    const p = read(`${MX}/pagesAdvB.tsx`);
    assert.equal(p.split('{ comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, lookaheadMs: 10 } }').length - 1, 3);
    assert.equal(p.split('{ comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, parallelBlendDb: -6, lookaheadMs: 10 } }').length - 1, 3);
  });
  const dry = renderMix(DRUMS_ONLY);
  const insert = matched(dry, { ...DRUMS_ONLY, kick: { comp: CRUSH }, snare: { comp: CRUSH }, perc: { comp: CRUSH } });
  const parallel = matched(dry, { ...DRUMS_ONLY, kick: { comp: PAR }, snare: { comp: PAR }, perc: { comp: PAR } });
  it('same loudness: all three within 0.1 dB RMS', () => {
    assert.ok(Math.abs(insert.rmsDb - dry.rmsDb) < 0.1 && Math.abs(parallel.rmsDb - dry.rmsDb) < 0.1);
  });
  it('INSERT COMP peaks below 0 dBFS (it peaked at +5.6 dBFS and clipped)', () => {
    assert.ok(insert.peakDb <= -1, `insert peak ${insert.peakDb.toFixed(2)} dBFS`);
  });
  it('INSERT COMP’s crest reads at least 1.5 dB LOWER than the dry kit’s (it read 7 dB HIGHER: 29.8 against 22.6)', () => {
    assert.ok(crest(insert) <= crest(dry) - 1.5, `crest: dry ${crest(dry).toFixed(1)}, insert ${crest(insert).toFixed(1)}`);
  });
  it('PARALLEL stays within 2 dB of the dry kit’s crest and above the insert’s', () => {
    assert.ok(Math.abs(crest(parallel) - crest(dry)) <= 2, `crest: dry ${crest(dry).toFixed(1)}, parallel ${crest(parallel).toFixed(1)}`);
    assert.ok(crest(parallel) > crest(insert));
  });
});

// ── 4 · the lead's presence (Advanced p7, Beginning p8, Advanced p19) ────────
//
// THRESHOLDS, and why. A level change of about 1 dB is the usual just-
// noticeable difference for a sound's level in a band, so 1 dB is the floor
// for "the move changes the lead". A move only matters if the band holds real
// lead energy, so the lead's 2–4 kHz band must hold at least 1/100 of its
// power (−20 dB; it held −87 dB, i.e. nothing), and above 5 kHz at most −20 dB
// (bright like a voice, not fizzy). For masking, the lead's 2–4 kHz level is
// compared with the crowding parts' 2–4 kHz level: a fix must improve that
// ratio by at least 3 dB (three JNDs), and after COMPLEMENTARY the lead must be
// within 3 dB of the crowders in its own pocket, so it is no longer buried
// under them there.

const FFT = 4096;
const TW_RE = Float64Array.from({ length: FFT / 2 }, (_, k) => Math.cos((-2 * Math.PI * k) / FFT));
const TW_IM = Float64Array.from({ length: FFT / 2 }, (_, k) => Math.sin((-2 * Math.PI * k) / FFT));
/** Averaged power spectrum (Hann, 50 % overlap, radix-2 FFT). */
function powerSpectrum(x: Float32Array): Float64Array {
  const half = FFT / 2;
  const acc = new Float64Array(half);
  const re = new Float64Array(FFT);
  const im = new Float64Array(FFT);
  for (let start = 0; start + FFT <= x.length; start += half) {
    for (let i = 0; i < FFT; i++) {
      re[i] = x[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT));
      im[i] = 0;
    }
    for (let i = 1, j = 0; i < FFT; i++) {
      let bit = FFT >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let len = 2; len <= FFT; len <<= 1) {
      const step = FFT / len;
      for (let i = 0; i < FFT; i += len) {
        for (let k = 0; k < len / 2; k++) {
          const cr = TW_RE[k * step];
          const ci = TW_IM[k * step];
          const a = i + k;
          const b = a + len / 2;
          const vr = re[b] * cr - im[b] * ci;
          const vi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - vr;
          im[b] = im[a] - vi;
          re[a] += vr;
          im[a] += vi;
        }
      }
    }
    for (let k = 0; k < half; k++) acc[k] += re[k] * re[k] + im[k] * im[k];
  }
  return acc;
}
const bandDb = (p: Float64Array, lo: number, hi: number) => {
  let s = 0;
  for (let k = 0; k < p.length; k++) {
    const f = (k * SR) / FFT;
    if (f >= lo && f < hi) s += p[k];
  }
  return 10 * Math.log10(s + 1e-30);
};
const ALL = ['kick', 'snare', 'perc', 'bass', 'gtr', 'keys', 'lead', 'bgv'] as const;
/** The power spectrum of just these tracks, at the settings of `s`. */
const partsSpectrum = (s: MixSettings, keep: readonly string[]) => {
  const only: MixSettings = {};
  for (const id of ALL) only[id] = keep.includes(id) ? { ...(s[id] ?? {}) } : { mute: true };
  const m = renderMix(only);
  const mono = new Float32Array(m.stereo.l.length);
  for (let i = 0; i < mono.length; i++) mono[i] = (m.stereo.l[i] + m.stereo.r[i]) / 2;
  return powerSpectrum(mono);
};
const PRES: [number, number] = [2000, 4000];
/** Lead's 2–4 kHz level minus the named parts' 2–4 kHz level, in dB. */
const leadOver = (s: MixSettings, crowd: readonly string[]) => bandDb(partsSpectrum(s, ['lead']), ...PRES) - bandDb(partsSpectrum(s, crowd), ...PRES);

describe('D98 · 02-9 the lead has a voice’s presence, so the 2.6 kHz moves are audible', () => {
  const lead = sessionStems().lead;
  const lp = powerSpectrum(lead);
  const total = bandDb(lp, 0, SR / 2);
  it('the lead holds real energy at 2–4 kHz (≥ −20 dB of its total; it held −87 dB) and is not fizzy above 5 kHz (≤ −20 dB)', () => {
    const pres = bandDb(lp, ...PRES) - total;
    const fizz = bandDb(lp, 5000, SR / 2) - total;
    assert.ok(pres >= -20, `2–4 kHz ${pres.toFixed(1)} dB re total`);
    assert.ok(fizz <= -20, `above 5 kHz ${fizz.toFixed(1)} dB re total`);
  });
  it('the lead is still in tune with its old body: the first three harmonics are unchanged (0.7, 0.22, 0.08)', () => {
    assert.match(read(`${MX}/audio/mixAudio.ts`), /const amps: number\[\] = \[0, 0\.7, 0\.22, 0\.08\];/);
  });
  const leadBandChange = (hz: number, gainDb: number, q: number) => bandDb(powerSpectrum(applyBiquad(lead, peakEq(hz, gainDb, q))), ...PRES) - bandDb(lp, ...PRES);

  it('Advanced p7: the +2 dB lift at 2.6 kHz raises the lead’s presence band by ≥ 1 dB', () => {
    assert.ok(leadBandChange(2600, 2, 1.3) >= 1);
  });
  it('Advanced p7: COMPLEMENTARY brings the lead ≥ 3 dB forward against keys and guitar at 2–4 kHz, to within 3 dB of them', () => {
    const p = read(`${MX}/pagesAdvB.tsx`);
    assert.match(p, /keys: \{ faderDb: 2, eq: \{ hz: 2600, gainDb: -5, q: 1\.1 \} \},\n\s*gtr: \{ faderDb: 2, eq: \{ hz: 2600, gainDb: -4, q: 1\.1 \} \},\n\s*lead: \{ eq: \{ hz: 2600, gainDb: 2, q: 1\.3 \} \},/);
    const crowded: MixSettings = { keys: { faderDb: 2 }, gtr: { faderDb: 2 } };
    const compl: MixSettings = { keys: { faderDb: 2, eq: { hz: 2600, gainDb: -5, q: 1.1 } }, gtr: { faderDb: 2, eq: { hz: 2600, gainDb: -4, q: 1.1 } }, lead: { eq: { hz: 2600, gainDb: 2, q: 1.3 } } };
    const before = leadOver(crowded, ['keys', 'gtr']);
    const after = leadOver(compl, ['keys', 'gtr']);
    assert.ok(after - before >= 3, `lead over keys+gtr: ${before.toFixed(1)} → ${after.toFixed(1)} dB`);
    assert.ok(after >= -3, `after COMPLEMENTARY the lead is ${after.toFixed(1)} dB against keys+gtr at 2–4 kHz`);
  });
  it('Beginning p8: the EQ fix (guitar −6 dB at 2.6 kHz) brings the lead ≥ 3 dB forward against the guitar at 2–4 kHz', () => {
    assert.match(read(`${MX}/pagesC.tsx`), /delta: \{ gtr: \{ faderDb: 4, eq: \{ hz: 2600, gainDb: -6, q: 1\.2 \} \} \}/);
    const before = leadOver({ gtr: { faderDb: 4 } }, ['gtr']);
    const after = leadOver({ gtr: { faderDb: 4, eq: { hz: 2600, gainDb: -6, q: 1.2 } } }, ['gtr']);
    assert.ok(after - before >= 3, `lead over gtr: ${before.toFixed(1)} → ${after.toFixed(1)} dB`);
  });
  it('Advanced p19: the harsh case’s +6 dB on the lead raises its presence band ≥ 3 dB over the fixed +1 dB', () => {
    assert.match(read(`${MX}/pagesAdvD.tsx`), /flawed: \{ lead: \{ eq: \{ hz: 3200, gainDb: 6, q: 1\.2 \} \}/);
    assert.ok(leadBandChange(3200, 6, 1.2) - leadBandChange(3200, 1, 1.2) >= 3);
  });
});
