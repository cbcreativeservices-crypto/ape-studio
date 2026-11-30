/**
 * Grounding & Electrical Fundamentals — the Lesson 8 and Lesson 10 noise
 * engines (src/screens/lab/grounding/engine/hum.ts, Phase 4, 2026-11-29).
 *
 *   1. the FFT is the DFT (checked against a direct sum on mixed sizes) and
 *      keeps Parseval;
 *   2. the L10 buffers: 1 s at 48 kHz → 1 Hz bins; every recipe peak is in
 *      the FFT where the recipe says; 50 / 60 / 100 / 120 Hz resolve; the
 *      region key moves the power-line peaks and nothing else; A has no
 *      power-line peak; hiss and crackle have no single peak; seeded =
 *      repeatable; headroom kept; the waveform window is the stated 100 ms;
 *   3. the L8 illustrative model: PE is intact in every scenario, a loop on
 *      its own is not noise, the isolator breaks the loop, a second path
 *      leaves residual hum, and isolation leaves radio pickup unchanged;
 *   4. every scenario / sound id is the lesson's own, and no output says "safe".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const H = await import('../src/screens/lab/grounding/engine/hum.ts');
const { LESSON_08 } = await import('../src/screens/lab/grounding/data/lesson08.ts');
const { LESSON_10 } = await import('../src/screens/lab/grounding/data/lesson10.ts');

function dft(x: number[]): { re: number[]; im: number[] } {
  const n = x.length;
  const re: number[] = [];
  const im: number[] = [];
  for (let k = 0; k < n; k++) {
    let a = 0;
    let b = 0;
    for (let j = 0; j < n; j++) {
      a += x[j] * Math.cos((2 * Math.PI * j * k) / n);
      b -= x[j] * Math.sin((2 * Math.PI * j * k) / n);
    }
    re.push(a);
    im.push(b);
  }
  return { re, im };
}

describe('1. the FFT', () => {
  for (const n of [1, 2, 7, 12, 30, 48, 60, 120, 375]) {
    it(`matches a direct DFT at N = ${n}`, () => {
      let s = 12345;
      const x = Array.from({ length: n }, () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) * 2 - 1);
      const a = H.fft(x);
      const b = dft(x);
      for (let k = 0; k < n; k++) {
        assert.ok(Math.abs(a.re[k] - b.re[k]) < 1e-9 * n, `re[${k}]`);
        assert.ok(Math.abs(a.im[k] - b.im[k]) < 1e-9 * n, `im[${k}]`);
      }
    });
  }
  it('keeps Parseval on the full 48 000-point size', () => {
    const x = Array.from({ length: H.HUM_N }, (_, i) => Math.sin(i * 0.37) + 0.3 * Math.cos(i * 1.91));
    const X = H.fft(x);
    let et = 0;
    let ef = 0;
    for (let i = 0; i < x.length; i++) {
      et += x[i] * x[i];
      ef += X.re[i] * X.re[i] + X.im[i] * X.im[i];
    }
    assert.ok(Math.abs(ef / x.length - et) / et < 1e-9);
  });
  it('a full-scale sine on a bin reads 0 dB in its bin', () => {
    const x = Array.from({ length: H.HUM_N }, (_, i) => Math.sin((2 * Math.PI * 60 * i) / H.HUM_SR));
    const db = H.spectrumDb(x);
    assert.ok(Math.abs(db[60]) < 0.01, `${db[60]} dB`);
  });
});

describe('2. the Lesson 10 signatures', () => {
  it('1 s at 48 kHz: 1 Hz bins, 24 001 of them; a 100 ms waveform window', () => {
    assert.equal(H.HUM_SR, 48000);
    assert.equal(H.HUM_N, 48000);
    assert.equal(H.BIN_HZ, 1);
    const a = H.humAnalysis('mains_hum', 60, 'b');
    assert.equal(a.db.length, 24001);
    assert.equal(H.WAVE_WINDOW_MS, 100);
    assert.equal(a.wave.length, 4800);
  });

  it('every recipe peak is a real peak of the FFT, within 1 Hz, and B carries the noise below 400 Hz', () => {
    for (const sound of H.SOUND_IDS) {
      for (const region of H.REGIONS) {
        // the noise part alone (the program's own notes sit above 400 Hz)
        const db = H.spectrumDb(H.noiseBuffer(sound, region));
        for (const p of H.humRecipe(sound, region).peaks) {
          // the whine drifts a little (±12 Hz, ±24 Hz at its octave), so its peak may sit beside its center
          const tol = p.kind === 'tone' ? 30 : 1;
          const found = H.peakBin(db, p.hz - tol - 3, p.hz + tol + 3);
          assert.ok(Math.abs(found.hz - p.hz) <= tol, `${sound}/${region}: ${p.hz} Hz found at ${found.hz}`);
          const nearby = H.peakBin(db, p.hz + tol + 8, p.hz + tol + 14).db;
          assert.ok(found.db - nearby > 15, `${sound}/${region}: ${p.hz} Hz stands out (${found.db.toFixed(1)} vs ${nearby.toFixed(1)} dB)`);
          // the B buffer the page draws carries the same peak where no note sits
          if (p.hz < 400) assert.ok(Math.abs(H.humAnalysis(sound, region, 'b').db[Math.round(p.hz)] - db[Math.round(p.hz)]) < 1, `${sound} B at ${p.hz}`);
        }
      }
    }
  });

  it('the main peaks: power-line hum 60 (50), ripple 120 (100), transformer 120 (100), radio ≈ 217, whine in kHz', () => {
    const top = (s: string, r: 60 | 50, lo: number, hi: number) => H.peakBin(H.humAnalysis(s, r, 'b').db, lo, hi).hz;
    assert.equal(top('mains_hum', 60, 30, 300), 60);
    assert.equal(top('mains_hum', 50, 30, 300), 50);
    assert.equal(top('ripple', 60, 30, 300), 120);
    assert.equal(top('ripple', 50, 30, 300), 100);
    assert.equal(top('buzz', 60, 30, 300), 60);
    assert.equal(top('buzz', 50, 30, 300), 50);
    assert.equal(top('transformer_acoustic', 60, 30, 300), 120);
    assert.equal(top('transformer_acoustic', 50, 30, 300), 100);
    assert.ok(Math.abs(top('rf', 60, 30, 300) - 217) <= 1);
    const w = top('whine', 60, 1000, 20000);
    assert.ok(Math.abs(w - H.WHINE_HZ) <= 20, `whine at ${w}`);
  });

  it('50 and 60 Hz resolve in one spectrum (a dip of more than 20 dB between them), and 100 and 120 Hz', () => {
    const x = Array.from({ length: H.HUM_N }, (_, i) => {
      const t = i / H.HUM_SR;
      return 0.2 * (Math.sin(2 * Math.PI * 50 * t) + Math.sin(2 * Math.PI * 60 * t) + Math.sin(2 * Math.PI * 100 * t) + Math.sin(2 * Math.PI * 120 * t));
    });
    const db = H.spectrumDb(x);
    for (const [a, b] of [[50, 60], [100, 120]]) {
      const mid = Math.round((a + b) / 2);
      assert.ok(db[a] - db[mid] > 20 && db[b] - db[mid] > 20, `${a}/${b}: ${db[a]}, ${db[mid]}, ${db[b]}`);
    }
  });

  it('the region key moves the power-line peaks and changes nothing else', () => {
    for (const s of H.SOUND_IDS) {
      const a = H.humAnalysis(s, 60, 'b');
      const b = H.humAnalysis(s, 50, 'b');
      const same = a.db.every((v: number, i: number) => v === b.db[i]);
      assert.equal(same, !H.REGION_SOUNDS.includes(s), s);
    }
  });

  it('A is the clean program: no peak at 50, 60, 100 or 120 Hz, whatever the sound', () => {
    for (const s of H.SOUND_IDS) {
      const a = H.humAnalysis(s, 60, 'a');
      for (const f of [50, 60, 100, 120]) assert.ok(a.db[f] < -70, `${s} A at ${f} Hz: ${a.db[f]}`);
      assert.equal(a.recipe.peaks.length, 0);
    }
    // and "clean" B is the program alone
    const c = H.humAnalysis('clean', 60, 'b');
    for (const f of [50, 60, 100, 120]) assert.ok(c.db[f] < -70, `clean B at ${f}`);
  });

  it('hiss and crackle are broadband: no single peak towers over the band', () => {
    for (const s of ['hiss', 'crackle']) {
      const a = H.humAnalysis(s, 60, 'b');
      assert.equal(a.recipe.broadband, true);
      // in 30–300 Hz (no program there) the strongest bin is within 20 dB of the median
      const band = Array.from(a.db.slice(30, 301)).sort((x, y) => x - y);
      const med = band[Math.floor(band.length / 2)];
      assert.ok(band.at(-1)! - med < 20, `${s}: ${band.at(-1)} vs median ${med}`);
      assert.ok(med > -95, `${s}: energy is there (${med} dB)`);
    }
  });

  it('radio interference does not line up with 60 / 120 (50 / 100) Hz', () => {
    const a = H.humAnalysis('rf', 60, 'b');
    for (const f of [50, 60, 100, 120]) assert.ok(a.db[f] < a.db[217] - 25, `${f} Hz`);
  });

  it('seeded: the same state always gives the same buffer; headroom is kept; nothing is NaN', () => {
    for (const s of H.SOUND_IDS) {
      const x = H.humSignal(s, 60, 'b');
      const y = H.humSignal(s, 60, 'b');
      assert.ok(x.every((v: number, i: number) => v === y[i]), s);
      let peak = 0;
      for (const v of x) {
        assert.ok(Number.isFinite(v), s);
        peak = Math.max(peak, Math.abs(v));
      }
      assert.ok(peak < 0.8, `${s} peak ${peak}`);
    }
  });

  it('the crackle waveform window always shows a pop', () => {
    const a = H.humAnalysis('crackle', 60, 'b');
    const p = H.humAnalysis('crackle', 60, 'a');
    let maxDiff = 0;
    for (let i = 0; i < a.wave.length; i++) maxDiff = Math.max(maxDiff, Math.abs(a.wave[i] - p.wave[i]));
    assert.ok(maxDiff > 0.1, `pop in view: ${maxDiff}`);
  });

  it('the waveform is the buffer itself on the time base: a 60 Hz hum repeats every 800 samples (16.7 ms)', () => {
    const n = H.noiseBuffer('mains_hum', 60);
    for (const i of [0, 100, 337, 2000]) assert.ok(Math.abs(n[i] - n[i + 800]) < 1e-6);
  });

  it('every sound and region the page offers is the lesson’s own', () => {
    const ids = LESSON_10.interaction.states.map((s: { id: string }) => s.id);
    assert.deepEqual([...H.SOUND_IDS], ids);
    const w = LESSON_10.walkthrough.find((s: { id: string }) => s.id === 'region_50');
    assert.equal(w.target.value, '50');
  });

  it('fmtHz reads plainly', () => {
    assert.equal(H.fmtHz(60), '60 Hz');
    assert.equal(H.fmtHz(216.7), '≈ 217 Hz');
    assert.equal(H.fmtHz(4700), '≈ 4.7 kHz');
    assert.equal(H.fmtHz(NaN), '—');
  });
});

describe('3. the Lesson 8 illustrative model', () => {
  it('protective earth is intact in every scenario (no input removes it)', () => {
    for (const s of H.L08_SCENARIOS) {
      const m = H.groundLoopModel(s);
      assert.deepEqual(m.pe, { mixer: true, speaker: true }, s);
    }
    // a nonsense input falls back to the healthy system, PE still intact
    assert.deepEqual(H.groundLoopModel('lift_pe' as never).pe, { mixer: true, speaker: true });
  });
  it('a loop on its own is not noise: the healthy system has the loop and negligible noise', () => {
    const m = H.groundLoopModel('s1_healthy');
    assert.deepEqual(m.loops, ['pe_shield']);
    assert.equal(m.word, 'NEGLIGIBLE');
    assert.equal(m.bars, 0);
  });
  it('the same loop on a susceptible input is audible hum', () => {
    const m = H.groundLoopModel('s2_susceptible');
    assert.deepEqual(m.loops, ['pe_shield']);
    assert.equal(m.kind, 'hum');
    assert.equal(m.word, 'AUDIBLE HUM');
    assert.equal(m.bars, H.NOISE_BARS);
  });
  it('the isolator breaks the signal-side loop, both PE stay, the hum drops away', () => {
    const m = H.groundLoopModel('s3_isolator');
    assert.deepEqual(m.loops, []);
    assert.equal(m.brokenAt, 'isolator');
    assert.equal(m.word, 'NEGLIGIBLE');
  });
  it('a second path leaves residual hum: lower than without the isolator, more than with it alone', () => {
    const s2 = H.groundLoopModel('s2_susceptible');
    const s3 = H.groundLoopModel('s3_isolator');
    const s4 = H.groundLoopModel('s4_second_path');
    assert.deepEqual(s4.loops, ['usb']);
    assert.ok(s4.humLevel < s2.humLevel && s4.humLevel > s3.humLevel);
    assert.equal(s4.kind, 'hum');
    assert.ok(s4.bars > 0 && s4.bars < s2.bars);
  });
  it('radio pickup is unchanged by isolation', () => {
    const m = H.groundLoopModel('s5_rf');
    assert.equal(m.kind, 'radio');
    const withIso = H.modelNoise({ ...m.setup, isolator: true }).radioLevel;
    const without = H.modelNoise({ ...m.setup, isolator: false }).radioLevel;
    assert.equal(withIso, without);
    assert.ok(withIso > 0.5);
  });
  it('every scenario id is the lesson’s own', () => {
    assert.deepEqual([...H.L08_SCENARIOS], LESSON_08.interaction.states.map((s: { id: string }) => s.id));
  });
});

describe('4. no "safe" verdict', () => {
  it('no model word or recipe says "safe"', () => {
    const words = H.L08_SCENARIOS.map((s: string) => JSON.stringify(H.groundLoopModel(s)));
    for (const s of H.SOUND_IDS) words.push(JSON.stringify(H.humRecipe(s, 60)));
    for (const w of words) assert.doesNotMatch(w, /safe/i);
  });
});
