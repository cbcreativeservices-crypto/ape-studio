/**
 * Workspaces — Loudness (owner buildout 2026-08-07):
 * Loudness Normalization · Loudness & True-Peak (ITU-R BS.1770-5 mechanics).
 * Section 'levels'. Same pattern as wave.ts.
 *
 * LUFS / LU / dBTP have no dedicated QuantityKind; they ride 'number' fields
 * whose LABELS carry the unit, while gain CHANGES use 'db' (1 LU = 1 dB).
 */
import type { Workspace } from '../calcTypes';
import { fmt, fmtSamples } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

/** Owner decision 2026-10-23 (item 7, D53): loudness is refused in words
 *  outside −70…0 LUFS (BS.1770 gating ignores anything below −70 LUFS) and
 *  true peak outside −60…+6 dBTP — a −9,000,000 LUFS master printed a
 *  "9000000 dB" gain change. */
const lufsField = (name: string) => ({
  range: [-70, 0] as const,
  rangeMsg: `${name} must be from −70 to 0 LUFS — real program loudness sits inside that span (BS.1770 gating ignores anything below −70 LUFS). Check the reading.`,
});
const truePeakField = (name: string) => ({
  range: [-60, 6] as const,
  rangeMsg: `${name} must be from −60 to +6 dBTP — the span a real true-peak reading or ceiling falls in. Check the reading.`,
});

/** Owner ruling 2026-10-04: a NEGATIVE margin to the ceiling is a level OVER
 *  the ceiling — it reads "OVER CEILING BY x dB" with the positive amount,
 *  never "MARGIN TO CEILING −x dB". Zero and positive keep "MARGIN TO CEILING".
 *  The boundary is decided on the value as displayed: results print at sig
 *  figures (fmt), which never rounds a non-zero value to 0, so only float
 *  noise (|m| < 1e-9 dB, far below any figure shown) is snapped to an exact 0
 *  — there is never a "−0" and never an "OVER CEILING BY 0". */
export function ceilingMargin(margin: number): { label: 'MARGIN TO CEILING' | 'OVER CEILING BY'; value: number } {
  const m = Number.isFinite(margin) && Math.abs(margin) < 1e-9 ? 0 : margin;
  return m < 0 ? { label: 'OVER CEILING BY', value: -m } : { label: 'MARGIN TO CEILING', value: m };
}

/** COMMON LOUDNESS TARGETS — verified 2026-10-04 against each publisher (owner
 *  ruling: "use your recommendations"). The old table lumped Spotify, Amazon
 *  and YouTube together at −1 dBTP, gave Apple Music a −1 dBTP ceiling Apple
 *  does not publish, and called streaming playback levels "targets" — a
 *  platform's level is where it TURNS PLAYBACK TO, not a mastering requirement.
 *  Only published tolerances are given; where a platform publishes nothing,
 *  the row says so. */
const PLAYBACK = 'Playback level — loud tracks are turned down; not a mastering requirement';
export const LOUDNESS_TARGETS: readonly { who: string; loudness: string; truePeak: string; kind: string; source: string }[] = [
  { who: 'Spotify', loudness: '−14 LUFS (Normal; Loud −11, Quiet −19)', truePeak: 'Below −1 dBTP; below −2 dBTP for masters louder than −14 LUFS', kind: PLAYBACK, source: 'Spotify for Artists, “Loudness normalization” (read 2026-10-04)' },
  { who: 'Apple Music', loudness: '−16 LUFS (Sound Check)', truePeak: 'Not published', kind: PLAYBACK, source: 'Apple, 2022 (as reported); Sound Check' },
  { who: 'YouTube', loudness: 'About −14 LUFS', truePeak: 'Not published', kind: PLAYBACK, source: 'Measured by engineers; YouTube publishes no figure' },
  { who: 'Amazon Music', loudness: '−14 LUFS', truePeak: '−2 dBTP advised', kind: PLAYBACK, source: 'Distributor guidance; no public Amazon spec found (2026-10-04)' },
  { who: 'TIDAL', loudness: '−14 LUFS (album normalization)', truePeak: 'Not published', kind: PLAYBACK, source: 'TIDAL, as reported (normalization on by default)' },
  { who: 'Broadcast — EBU R 128', loudness: '−23 LUFS ±0.5 LU (±1 LU live)', truePeak: 'Max −1 dBTP', kind: 'Delivery requirement', source: 'EBU R 128 (2020)' },
  { who: 'Broadcast — ATSC A/85 (US)', loudness: '−24 LKFS ±2 dB', truePeak: '−2 dBTP recommended', kind: 'Delivery requirement (CALM Act)', source: 'ATSC A/85:2013' },
  { who: 'Apple Podcasts', loudness: '−16 LKFS ±1 dB', truePeak: 'Max −1 dBTP', kind: 'Delivery recommendation', source: 'Apple Podcasts, “Audio requirements” (read 2026-10-04)' },
  { who: 'AES TD1008 streaming', loudness: '−16 LUFS music; −18 LUFS speech', truePeak: '—', kind: 'Distribution recommendation', source: 'AES TD1008 (2021)' },
];
/** The one-line honesty note under the table. */
export const LOUDNESS_TARGETS_NOTE =
  'Each figure comes from the source listed beside it. Platforms change their figures, so check the platform’s current spec. A streaming platform’s level is the level it normalizes playback to, not a mastering requirement: a louder master is simply turned down. Broadcast figures are delivery requirements.';

const LOUDNORM: Workspace = {
  id: 'loudnorm',
  name: 'Loudness Normalization',
  tagline: 'Match a target LUFS & keep true peak safe',
  section: 'levels',
  reportPrefix: 'LUFS',
  intro:
    'Streaming services and broadcasters each set a loudness target in LUFS. This tool finds the gain ' +
    'change to hit a target from your measured integrated loudness, then checks whether that move ' +
    'pushes your true peak past a safe ceiling.',
  whyItMatters:
    'If your master is too loud, the platform turns it DOWN, so you crushed its dynamics for nothing. ' +
    'If it is too quiet, some platforms turn it up, often only as far as its peaks allow, while others leave it quieter than the tracks around it. Normalization changes the level, not the tone. ' +
    'The goal is to land on target with peaks under the ceiling, so no limiter has to step in on playback.',
  example:
    'A master at −9 LUFS aimed at Spotify’s −14 LUFS will be turned down 5 dB at playback, so its −0.5 dBTP peak plays back at −5.5 dBTP. ' +
    'But Spotify turns it down in the player, not in your file: a master louder than −14 LUFS should itself peak below −2 dBTP to avoid distortion when it is encoded, ' +
    'so this −0.5 dBTP master still needs about 1.5 dB more peak limiting.',
  mistakes: [
    'Mastering hotter than the target "to be safe" — the platform just attenuates it, so the extra loudness is gone and you crushed the dynamics for nothing.',
    'Forgetting true peak moves WITH the gain — lowering loudness also lowers peaks; RAISING loudness can push peaks over the ceiling.',
    'Confusing LUFS (a loudness average) with dBTP (a peak) — you must satisfy both the loudness target and the peak ceiling.',
  ],
  warnings:
    'Level-only model: gain = target − measured (1 LU = 1 dB); resulting true peak = old TP + gain. ' +
    'The peak check applies when you apply the gain to the file yourself (broadcast delivery, or raising a quiet master). ' +
    'When a streaming platform turns a loud master down at playback, your file is encoded at its original peak — check your master’s own true peak against the platform’s ceiling (Spotify: below −2 dBTP for masters louder than −14 LUFS). ' +
    'Real integrated loudness is the gated K-weighted BS.1770 measurement of the whole program — ' +
    'this assumes you already measured it correctly.',
  glossary: ['LUFS', 'True Peak', 'Loudness', 'Dynamic Range', 'Gain Staging'],
  fields: [
    { key: 'measured', name: 'MEASURED LOUDNESS (LUFS)', quantity: 'number', signed: true, ...lufsField('MEASURED LOUDNESS (LUFS)'), placeholder: '-9', help: 'Your program’s integrated loudness, in LUFS.' },
    { key: 'target', name: 'TARGET LOUDNESS (LUFS)', quantity: 'number', signed: true, ...lufsField('TARGET LOUDNESS (LUFS)'), placeholder: '-14', help: 'The level to match, in LUFS — a streaming platform’s playback level or a broadcast delivery spec (see the table under the result).' },
    { key: 'truePeak', name: 'CURRENT TRUE PEAK (dBTP)', quantity: 'number', signed: true, ...truePeakField('CURRENT TRUE PEAK (dBTP)'), placeholder: '-0.5', help: 'Your master’s measured true-peak level, in dBTP.' },
    { key: 'ceiling', name: 'TRUE-PEAK CEILING (dBTP)', quantity: 'number', signed: true, ...truePeakField('TRUE-PEAK CEILING (dBTP)'), placeholder: '-1', help: 'The maximum true peak you’ll allow, in dBTP.' },
  ],
  functions: [
    {
      key: 'normalize',
      name: 'Gain to hit a target & peak check',
      inputs: ['measured', 'target', 'truePeak', 'ceiling'],
      formula: 'gain = target − measured; new TP = TP + gain',
      plainFormula:
        'The gain change equals the target loudness minus your measured loudness; the new true peak equals the old true peak plus that same gain.',
      explain:
        'Streaming services and broadcasters each set a loudness target in LUFS. One loudness unit (LU) equals one dB. This finds the gain change needed to reach the target from your measured integrated loudness, then adds that same change to your true peak to check whether it stays under the ceiling. It changes level, not tone.',
      keySymbols: ['−'],
      compute: (v) => {
        const gain = n(v.target) - n(v.measured);
        const newTP = n(v.truePeak) + gain;
        // Comp A audit C19 (2026-11-26): float noise on an exact landing read
        // "OVER CEILING BY 3.331e-16 dB"; the file's own ceilingMargin snaps it.
        const m = ceilingMargin(n(v.ceiling) - newTP);
        return [
          { label: 'GAIN CHANGE', value: gain, quantity: 'db', meaning: 'db:gain' },
          { label: 'RESULTING TRUE PEAK (dBTP)', value: newTP, quantity: 'number', chainable: false },
          // Label wording is the owner's (2026-10-04): HEADROOM TO CEILING when under.
          { label: m.label === 'OVER CEILING BY' ? 'OVER CEILING BY' : 'HEADROOM TO CEILING', value: m.value, quantity: 'db', chainable: false },
        ];
      },
      note: LOUDNESS_TARGETS_NOTE,
      table: () => ({
        title: 'COMMON LOUDNESS TARGETS',
        cols: ['Platform / standard', 'Loudness', 'True peak', 'What it is', 'Source'],
        rows: LOUDNESS_TARGETS.map((r) => [r.who, r.loudness, r.truePeak, r.kind, r.source]),
      }),
      steps: (v) => {
        const gain = n(v.target) - n(v.measured);
        const newTP = n(v.truePeak) + gain;
        const m = ceilingMargin(n(v.ceiling) - newTP);
        return [
          `Gain = ${fmt(n(v.target))} − (${fmt(n(v.measured))}) = ${fmt(gain)} dB (${gain > 0 ? 'turn up' : gain < 0 ? 'turn down' : 'no change'}).`,
          `True peak moves to ${fmt(n(v.truePeak))} + (${fmt(gain)}) = ${fmt(newTP)} dBTP.`,
          m.label === 'OVER CEILING BY'
            ? `That is ${fmt(m.value)} dB OVER the ${fmt(n(v.ceiling))} dBTP ceiling — limit the peaks or lower the level before export.`
            : `That leaves ${fmt(m.value)} dB under the ${fmt(n(v.ceiling))} dBTP ceiling — safe.`,
        ];
      },
    },
  ],
};

const LOUDTP: Workspace = {
  id: 'loudtp',
  name: 'Loudness & True-Peak (BS.1770-5)',
  tagline: 'Windows, LU differences & true-peak margin',
  section: 'levels',
  reportPrefix: 'BS1770',
  intro:
    'ITU-R BS.1770-5 defines how loudness is actually measured: K-weighting, gating, and fixed ' +
    'time windows, with true peak found by oversampling. This workspace shows how that works ' +
    'in practice: window sizes, what a difference in loudness units (LU) means, and how much margin true peak needs.',
  whyItMatters:
    'Once you understand the measurement, you can see why momentary and short-term meters react at ' +
    'different speeds, why 10 LU sounds roughly twice as loud, and why a track that reads −0.1 dBFS ' +
    'on a sample meter can still read over on the true-peak meter and clip a converter or codec.',
  example:
    'At 48 kHz the momentary (400 ms) window is 19,200 samples and the short-term (3 s) window is ' +
    '144,000. A section 6 LU louder than another sounds about 2^(6/10) ≈ 1.5× as loud.',
  mistakes: [
    'Trusting a sample-peak meter for delivery — inter-sample peaks often sit about 1 dB above the sample peaks, and 3 dB or more on some hot material; only a true-peak (oversampled) meter catches them.',
    'Treating momentary, short-term, and integrated readings as one number — they use different windows and gating and answer different questions.',
    'Assuming +6 dB is "twice as loud" — as a rough guide, it takes about +10 LU to sound twice as loud, not +6.',
  ],
  warnings:
    'This workspace only teaches how the measurement works; it does not measure audio. Window lengths: momentary 400 ms, short-term 3 s; integrated loudness uses 400 ms blocks with 75% overlap. ' +
    'Perceived-loudness doubling ≈ +10 LU is a psychoacoustic rule of thumb. Real BS.1770 loudness ' +
    'requires the full gated K-weighted algorithm on the audio; true peak requires oversampling to at least 192 kHz (4× at 48 kHz).',
  glossary: ['LUFS', 'True Peak', 'K-weighting', 'Loudness', 'Gating'],
  fields: [
    { key: 'sr', name: 'SAMPLE RATE', quantity: 'samplerate', defaultUnit: 'srkhz', placeholder: '48', help: 'Sample rate, to size the measurement windows.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sample rate must be greater than zero.' } },
    { key: 'lufsA', name: 'LOUDNESS A (LUFS)', quantity: 'number', signed: true, ...lufsField('LOUDNESS A (LUFS)'), placeholder: '-14', help: 'First loudness value to compare, in LUFS.' },
    { key: 'lufsB', name: 'LOUDNESS B (LUFS)', quantity: 'number', signed: true, ...lufsField('LOUDNESS B (LUFS)'), placeholder: '-20', help: 'Second loudness value to compare, in LUFS.' },
    { key: 'samplePeak', name: 'SAMPLE PEAK (dBFS)', quantity: 'number', signed: true, placeholder: '-0.1', help: 'The peak read by a sample-based meter, in dBFS.' },
    { key: 'lossy', name: 'LOSSY DELIVERY?', quantity: 'number', nonNegative: true, integer: true, range: [0, 1], placeholder: '0', help: 'Enter 1 if the target is a lossy codec (MP3/AAC), 0 if lossless.' },
  ],
  functions: [
    {
      key: 'windows',
      name: 'Measurement window sizes',
      inputs: ['sr'],
      formula: 'momentary = 0.4 s; short-term = 3 s (× sample rate)',
      plainFormula:
        'The momentary window is 0.4 seconds and the short-term window is 3 seconds, each multiplied by the sample rate to get a length in samples.',
      explain:
        'BS.1770 and the EBU meter spec measure loudness over fixed time windows. This turns those windows — 400 ms for the fast momentary meter and 3 s for the smoothed short-term meter — into a count of samples at your sample rate, and shows the 100 ms step between 400 ms blocks (75% overlap). The window length, not the step, is what makes the two meters react at different speeds.',
      keySymbols: ['×'],
      // A window must hold whole samples (audit R2, 2026-10-23): 0.048 Hz
      // printed a "0.0192 samples" momentary window.
      refuse: (v) =>
        0.1 * n(v.sr) < 1
          ? `At ${fmt(n(v.sr))} Hz a 100 ms block step holds less than one sample — enter a real sample rate (for example 48 kHz).`
          : null,
      compute: (v) => {
        return [
          { label: 'MOMENTARY WINDOW (400 ms)', value: 0.4 * n(v.sr), quantity: 'samples', chainable: false },
          { label: 'SHORT-TERM WINDOW (3 s)', value: 3 * n(v.sr), quantity: 'samples', chainable: false },
          { label: 'BLOCK STEP (75% overlap)', value: 0.1 * n(v.sr), quantity: 'samples', chainable: false },
        ];
      },
      steps: (v) => [
        `Momentary = 0.4 s × ${fmtSamples(n(v.sr))} = ${fmtSamples(0.4 * n(v.sr))} samples; short-term = 3 s × ${fmtSamples(n(v.sr))} = ${fmtSamples(3 * n(v.sr))} samples.`,
        `400 ms blocks step every 100 ms (${fmtSamples(0.1 * n(v.sr))} samples), so they overlap 75%. The short 400 ms window is why the momentary meter reacts fast; the 3 s window is why the short-term meter smooths.`,
      ],
    },
    {
      key: 'loudnessDelta',
      name: 'Loudness difference & perceived ratio',
      inputs: ['lufsA', 'lufsB'],
      formula: 'ΔLU = A − B; perceived ≈ 2^(ΔLU/10)',
      plainFormula:
        'The loudness difference in LU equals A minus B; the perceived loudness ratio is about two raised to that difference divided by ten.',
      explain:
        'Compares two loudness values (one LU equals one dB) and estimates how much louder one sounds. Because a change of roughly ten LU is heard as about twice as loud, the perceived ratio is two raised to the difference over ten — a psychoacoustic rule of thumb, not an exact law.',
      keySymbols: ['Δ', '−', '/', '≈', 'x²'],
      // A difference whose ratio overflows or underflows (audit R2) printed
      // "— ×" — said in words instead.
      refuse: (v) => {
        const r = Math.pow(2, (n(v.lufsA) - n(v.lufsB)) / 10);
        return Number.isFinite(r) && r > 0
          ? null
          : 'Those loudness values are too far apart for any real program — check both readings (integrated loudness of real audio sits above about −70 LUFS).';
      },
      compute: (v) => {
        const d = n(v.lufsA) - n(v.lufsB);
        // WITH its sign (audit R2, 2026-10-23 — a real MISMATCH): A at −28 and
        // B at −20 LUFS read "1.741×", as if the quieter A were the louder.
        const r = Math.pow(2, d / 10);
        return [
          { label: 'DIFFERENCE (LU)', value: d, quantity: 'number' },
          { label: 'PERCEIVED LOUDNESS RATIO', value: r, quantity: 'ratio', chainable: false },
          { label: 'WHICH SOUNDS LOUDER', text: louderText(d, r) },
        ];
      },
      steps: (v) => {
        const d = n(v.lufsA) - n(v.lufsB);
        const r = Math.pow(2, d / 10);
        return [
          `ΔLU = ${fmt(n(v.lufsA))} − (${fmt(n(v.lufsB))}) = ${fmt(d)} LU (1 LU = 1 dB).`,
          `Rough perceived ratio of A to B ≈ 2^(${fmt(d)}/10) = ${fmt(r)}× — by the rule of thumb that +10 LU sounds about twice as loud. ${louderText(d, r)}`,
        ];
      },
    },
    {
      key: 'truePeakMargin',
      name: 'True-peak ceiling & sample-peak margin',
      inputs: ['samplePeak', 'lossy'],
      formula: 'ceiling = −1 dBTP (lossless) or −2 dBTP (lossy)',
      plainFormula:
        'A commonly quoted true-peak ceiling is minus one dBTP; lossy delivery often uses minus two dBTP. Check the destination’s current spec.',
      explain:
        'Suggests a starting true-peak ceiling and shows your margin to it: −1 dBTP is a commonly quoted ceiling, and lossy delivery often uses −2 dBTP. A sample-peak meter can under-read: true inter-sample peaks can sit higher, sometimes by 3 dB or more, and lossy encoding (MP3/AAC) adds overshoot. Check the destination’s current spec, and measure true peak with an oversampling meter to be sure.',
      keySymbols: ['−'],
      note: 'Inter-sample peaks can exceed the sample peak, sometimes by 3 dB or more; lossy encoding adds overshoot, so lossy delivery often drops the ceiling to −2 dBTP. Check the destination’s current spec.',
      compute: (v) => {
        const ceiling = n(v.lossy) >= 1 ? -2 : -1;
        return [
          { label: 'SUGGESTED CEILING (dBTP)', value: ceiling, quantity: 'number', chainable: false },
          { label: 'SAMPLE-PEAK HEADROOM TO 0 dBFS', value: -n(v.samplePeak), quantity: 'db', chainable: false },
          { ...ceilingMargin(ceiling - n(v.samplePeak)), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const ceiling = n(v.lossy) >= 1 ? -2 : -1;
        const cm = ceilingMargin(ceiling - n(v.samplePeak));
        return [
          `${n(v.lossy) >= 1 ? 'Lossy' : 'Lossless'} delivery: the suggested true-peak ceiling is ${fmt(ceiling)} dBTP (a commonly quoted ceiling — check the destination’s current spec).`,
          `Your sample peak of ${fmt(n(v.samplePeak))} dBFS is ${fmt(Math.abs(n(v.samplePeak)))} dB ${n(v.samplePeak) > 0 ? 'above' : 'below'} full scale — but true peak can sit higher, sometimes by 3 dB or more.`,
          cm.label === 'OVER CEILING BY'
            ? `Sample peak − ceiling = ${fmt(n(v.samplePeak))} − (${fmt(ceiling)}) = ${fmt(cm.value)} dB OVER the ceiling — lower the level or limit before export; measure true peak with an oversampling meter to be sure.`
            : `Margin from sample peak to the ceiling = ${fmt(cm.value)} dB; measure true peak with an oversampling meter to be sure.`,
        ];
      },
    },
  ],
};

/** Which of A and B sounds louder, in words, from ΔLU = A − B. */
function louderText(d: number, r: number): string {
  if (d === 0) return 'A and B sound equally loud.';
  return d > 0
    ? `A sounds about ${fmt(r)}× as loud as B.`
    : `A sounds quieter — about ${fmt(r)}× as loud as B (B sounds about ${fmt(1 / r)}× as loud as A).`;
}

export const WORKSPACES_LOUDNESS: Workspace[] = [LOUDNORM, LOUDTP];
