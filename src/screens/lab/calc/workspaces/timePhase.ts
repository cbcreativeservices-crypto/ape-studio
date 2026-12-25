/**
 * Workspaces: Time · Phase · Digital timing — distance/delay/samples, phase &
 * time offset, comb filtering, buffer latency, FFT resolution.
 * Authored to the wave.ts exemplar (owner spec 2026-07-29).
 */
import type { Workspace } from '../calcTypes';
import { AIR_TEMP_FIELD, fmt, fmtCount, fmtInt, fmtSamples, snapWhole, speedOfSoundAir } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);
/** An angle folded into [0, 360) — −90 → 270, 450 → 90 (NaN stays NaN). */
const wrap360 = (deg: number) => ((deg % 360) + 360) % 360;
/** A product that is a whole number up to float noise IS that whole number
 *  (full-app run 2, 2026-10-01): 9 ms × 48 kHz = 431.99999999999994, so
 *  ROUNDED DOWN read 431 samples for an exact 432; 11 ms at 1 kHz read
 *  "10 full cycles + 360°" for exactly 11 cycles. Same 1e-9 rule as wholeCount. */
const denoise = snapWhole; // the shared P17 helper (calcUnits), pattern hunt 2026-10-02

/* ------------------------------------------------------------------ */
/* 1 · Distance · Delay · Samples                                      */
/* ------------------------------------------------------------------ */

const WS_DISTDELAY: Workspace = {
  id: 'distdelay',
  name: 'Distance · Delay · Samples',
  tagline: 'Meters ↔︎ milliseconds ↔︎ samples',
  section: 'waves',
  intro:
    'The distance sound travels, the time it takes, and the number of samples are three ways to measure the same ' +
    'journey. Convert any one into the others: how long a distance takes, how far a delay ' +
    'reaches, and how many samples that is at common sample rates.',
  whyItMatters:
    'System alignment, delay towers, drum-mic compensation, and plugin delay all depend on ' +
    'converting between distance, time, and samples. A speaker two meters closer arrives ~6 ms early; a DAW that reports latency in ' +
    'samples is giving you a time, and any time can be turned into a distance. Knowing how they connect lets ' +
    'you move between a tape measure, a delay knob, and a sample counter without hesitation.',
  example:
    'A delay tower stands in the audience, 30 m out from the main PA, at 20 °C. c ≈ 343.2 m/s, so t = 30 ÷ 343.2 ≈ 87.4 ms ' +
    '— dial that in, plus about 5–10 ms more, so the mains arrive first and the sound still ' +
    'seems to come from the stage. At 48 kHz the 87.4 ms is ' +
    '0.08741 × 48000 ≈ 4196 samples; a DSP that only accepts whole samples is at most half a ' +
    'sample (~10 µs, ~3.6 mm) from perfect.',
  mistakes: [
    'Forgetting temperature: 30 m of throw at a 10 °C load-in and at a 30 °C show differs by about 3 ms — enough to smear an alignment done in the morning.',
    'Confusing one-way with round-trip: a reflection off a back wall travels TO the wall and BACK, so its delay comes from the round-trip distance, twice the one-way figure.',
    'Rounding samples carelessly: for alignment you want the NEAREST whole sample, not a truncation — always rounding down at 44.1 kHz can quietly cost you most of a sample (~23 µs).',
    'Treating "1 ms per foot" as exact — it is a room-temperature rule of thumb (actually ~0.89 ms/ft at 20 °C); fine for sanity checks, not for final alignment.',
  ],
  warnings:
    'The speed of sound comes from the classroom dry-air model c = 331.3·√(1 + T/273.15); humidity and ' +
    'pressure move it by well under 1% in normal rooms. Real alignment is finished by ear or by ' +
    'a measurement system (dual-FFT transfer function), not by tape measure alone — obstacles, ' +
    'wind, and temperature gradients bend the simple picture outdoors.',
  glossary: ['Speed of sound', 'Latency', 'Sample Rate', 'Sample', 'Delay', 'Propagation'],
  fields: [
    {
      key: 'dist',
      name: 'DISTANCE',
      quantity: 'length',
      meaning: 'length:path',
      placeholder: '30',
      help: 'The one-way path the sound travels — speaker to listener, source to mic.',
    },
    {
      key: 'temp',
      name: 'AIR TEMPERATURE',
      quantity: 'temperature',
      signed: true,
      ...AIR_TEMP_FIELD,
      placeholder: '20',
      help: 'Sets the speed of sound in the classroom dry-air model.',
    },
    {
      key: 'delay',
      name: 'DELAY TIME',
      quantity: 'time',
      meaning: ['time:delay', 'time:latency'],
      defaultUnit: 'ms',
      placeholder: '87.4',
      help: 'A time offset — delay-line setting, measured arrival difference, reported latency.',
    },
    {
      key: 'smp',
      name: 'SAMPLES',
      quantity: 'samples',
      meaning: 'samples',
      placeholder: '4196',
      help: 'A count of samples — plugin delay report, DSP delay setting, region offset.',
    },
    {
      key: 'sr',
      name: 'SAMPLE RATE',
      quantity: 'samplerate',
      defaultUnit: 'srkhz',
      positive: true,
      placeholder: '48',
      help: 'Samples per second of the digital system (44.1 kHz, 48 kHz, 96 kHz…).',
      warn: { test: (x) => x < 8000 || x > 384000, msg: 'Outside the usual audio range (8 kHz – 384 kHz) — check the unit.' },
    },
  ],
  functions: [
    {
      key: 'distToDelay',
      name: 'Delay from distance',
      inputs: ['dist', 'temp'],
      formula: 't = d / c',
      plainFormula: 'The delay equals the distance divided by the speed of sound.',
      explain:
        'The distance sound travels, the time it takes, and the number of samples are three ways to measure one journey. This turns a distance into the time it takes to travel — the basis of delay-tower alignment and drum-mic compensation. The speed of sound comes from the air temperature.',
      keySymbols: ['/', 'c'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const t = n(v.dist) / c;
        return [
          { label: 'DELAY', value: t, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          // Second view of the row above. No unit in the label: a tap cycles the
          // unit the value prints, and outUnit is keyed by label, so it must not
          // repeat the row above either.
          { label: 'SAME DELAY', value: t, quantity: 'time', unit: 'us', chainable: false },
          { label: 'SPEED OF SOUND USED', value: c, quantity: 'speed', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = n(v.dist);
        const t = d / c;
        return [
          `c = 331.3 × √(1 + ${fmt(n(v.temp))}/273.15) = ${fmt(c)} m/s.`,
          `t = ${fmt(d)} m ÷ ${fmt(c)} m/s = ${fmt(t)} s = ${fmt(t * 1000)} ms.`,
          `In samples: ${fmtSamples(t * 44100)} at 44.1 kHz, ${fmtSamples(t * 48000)} at 48 kHz, ${fmtSamples(t * 96000)} at 96 kHz.`,
        ];
      },
      table: (v) => {
        const t = n(v.dist) / speedOfSoundAir(n(v.temp));
        const rows = [44100, 48000, 96000].map((sr) => [
          `${sr / 1000} kHz`,
          // fmtSamples, not fmt (audit R2, 2026-10-23): 4 figures cut 16782.5
          // to "16780" beside a NEAREST WHOLE of 16783.
          fmtSamples(t * sr),
          // fmtInt, not `${Math.round()}` (edge-case QA 2026-09-11): a
          // temperature below absolute zero makes c NaN, and the NEAREST WHOLE
          // column printed "NaN" beside an EXACT SAMPLES column already
          // reading '—'.
          fmtInt(t * sr),
        ]);
        return { title: 'Samples at common rates', cols: ['SAMPLE RATE', 'EXACT SAMPLES', 'NEAREST WHOLE'], rows };
      },
    },
    {
      key: 'delayToDist',
      name: 'Distance from delay (reverse)',
      inputs: ['delay', 'temp'],
      formula: 'd = c · t',
      plainFormula: 'The distance equals the speed of sound times the delay time.',
      explain:
        'The reverse: the physical offset a delay represents in air. A reported latency in milliseconds becomes the distance a sound would travel in that time — useful for picturing what a delay setting means on stage.',
      keySymbols: ['·', 'c'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = c * n(v.delay);
        return [
          { label: 'DISTANCE', value: d, quantity: 'length', meaning: 'length:path' },
          { label: 'SAME DISTANCE', value: d, quantity: 'length', unit: 'ft', chainable: false },
          { label: 'SPEED OF SOUND USED', value: c, quantity: 'speed', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const t = n(v.delay);
        return [
          `c = ${fmt(c)} m/s at ${fmt(n(v.temp))} °C.`,
          `d = ${fmt(c)} m/s × ${fmt(t)} s = ${fmt(c * t)} m (≈ ${fmt((c * t) / 0.3048)} ft) — the physical offset this delay represents in air.`,
        ];
      },
    },
    {
      key: 'smpToTime',
      name: 'Time from samples',
      inputs: ['smp', 'sr', 'temp'],
      formula: 't = N / sr',
      plainFormula: 'The time equals the number of samples divided by the sample rate.',
      explain:
        'Converts a sample count — a plugin delay report, a DSP setting, a region offset — into a time, and into the equivalent distance in air.',
      keySymbols: ['/'],
      compute: (v) => {
        const t = n(v.smp) / n(v.sr);
        const c = speedOfSoundAir(n(v.temp));
        return [
          { label: 'TIME', value: t, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          { label: 'SAME TIME', value: t, quantity: 'time', unit: 'us', chainable: false },
          { label: 'EQUIVALENT DISTANCE IN AIR', value: t * c, quantity: 'length', meaning: 'length:path' },
        ];
      },
      steps: (v) => {
        const N = n(v.smp);
        const sr = n(v.sr);
        const t = N / sr;
        const c = speedOfSoundAir(n(v.temp));
        return [
          `t = ${fmtCount(N)} sample${N === 1 ? '' : 's'} ÷ ${fmt(sr)} Hz = ${fmt(t)} s = ${fmt(t * 1000)} ms.`,
          `In air at ${fmt(n(v.temp))} °C that is ${fmt(t * c)} m — how far a mic would have to move to cause the same offset.`,
        ];
      },
    },
    {
      key: 'timeToSmp',
      name: 'Samples from time (reverse)',
      inputs: ['delay', 'sr'],
      formula: 'N = t · sr',
      plainFormula: 'The number of samples equals the time times the sample rate.',
      explain:
        'The reverse: how many samples fit in a delay time. A DSP that only accepts whole samples must pick a whole number, leaving a tiny residual — usually negligible, but that residual is why fractional-delay processing exists for precise alignment.',
      keySymbols: ['·'],
      compute: (v) => {
        const N = denoise(n(v.delay) * n(v.sr));
        return [
          { label: 'EXACT SAMPLES', value: N, quantity: 'samples', meaning: 'samples:delay' },
          { label: 'NEAREST WHOLE SAMPLE', text: `${fmtInt(N)} sample${fmtInt(N) === '1' ? '' : 's'} (error ${fmt(((Math.round(N) - N) / n(v.sr)) * 1e6)} µs)` },
          { label: 'ROUNDED DOWN / UP', text: `${fmtInt(Math.floor(N))} / ${fmtInt(Math.ceil(N))} samples` },
        ];
      },
      steps: (v) => {
        const t = n(v.delay);
        const sr = n(v.sr);
        const N = denoise(t * sr);
        return [
          `N = ${fmt(t * 1000)} ms × ${fmt(sr)} Hz = ${fmtSamples(N)} samples.`,
          `A DSP that only accepts whole samples must pick a whole number: the nearest is ${fmtInt(N)}, leaving ${fmt(Math.abs(Math.round(N) - N) / sr * 1e6)} µs of residual — usually negligible, but it is why fractional-delay processing exists.`,
        ];
      },
      table: (v) => {
        const N = denoise(n(v.delay) * n(v.sr));
        const sr = n(v.sr);
        const row = (name: string, k: number) => [
          name,
          `${k}`,
          `${fmt((k / sr) * 1000)} ms`,
          `${fmt(((k - N) / sr) * 1e6)} µs`,
        ];
        return {
          title: 'Whole-sample choices',
          cols: ['ROUNDING', 'SAMPLES', 'ACTUAL TIME', 'ERROR'],
          rows: [row('Nearest', Math.round(N)), row('Down', Math.floor(N)), row('Up', Math.ceil(N))],
        };
      },
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 2 · Phase & Time Offset                                             */
/* ------------------------------------------------------------------ */

const WS_PHASE: Workspace = {
  id: 'phase',
  name: 'Phase & Time Offset',
  tagline: 'Degrees ↔︎ time ↔︎ path difference',
  section: 'waves',
  intro:
    'Phase is time offset expressed as a fraction of one cycle. The same delay is a different number of degrees ' +
    'at every frequency, so two arrivals can add at one frequency and cancel ' +
    'at another. Convert between degrees, milliseconds, and path lengths, and find the ' +
    'frequencies where a given delay lands at 90°, 180°, and 360°.',
  whyItMatters:
    'Polarity checks, mic-pair placement, and system alignment all come down to how two signals add together. ' +
    'The trap is that one delay gives a different phase angle at every frequency: a fixed 0.5 ms offset ' +
    'is a harmless 18° at 100 Hz and a full cancellation at 1 kHz. Thinking in time offset (Δt) first and ' +
    'degrees second keeps you out of that trap.',
  example:
    'Snare top and bottom mics, after the usual polarity flip on the bottom, still differ by 0.3 ms. At 200 Hz (shell fundamental) that is ' +
    '360 × 200 × 0.0003 = 21.6° — nearly aligned. At 1.67 kHz it reaches 180° and the pair ' +
    'cancels; that is the hollow midrange you hear until you nudge the mic or delay one channel. ' +
    'The 180° frequency of any delay is simply 1/(2Δt).',
  mistakes: [
    'Treating "360°" as perfectly aligned: 360° at one frequency is a whole cycle late — the waveform looks the same there (and at its whole multiples), but most other frequencies sit at other angles, so the combined sound is still comb-filtered.',
    'Ignoring wrapping: an analyzer showing 30° could be 30°, 390°, or 750° of true offset — the display wraps every 360° and hides whole cycles.',
    'Assuming one phase value pins down one delay: at a single frequency, a phase φ and φ plus any whole number of 360° turns are indistinguishable, so a phase reading alone cannot tell you the absolute time offset.',
    'Confusing polarity inversion (180° at ALL frequencies, zero time) with a delay that happens to hit 180° at one frequency — the fix for one is a switch, for the other a mic move.',
  ],
  warnings:
    'These formulas cover an ideal case: one frequency and two arrivals. Real transfer-function phase ' +
    '(dual-FFT measurement) includes the device and room response, and unwrapping it to a true ' +
    'delay needs the whole curve, not one frequency. Path-difference math uses the classroom ' +
    'dry-air speed of sound.',
  glossary: ['Phase', 'Frequency', 'Polarity', 'Wavelength', 'Comb Filtering', 'Delay'],
  fields: [
    {
      key: 'f',
      name: 'FREQUENCY',
      quantity: 'frequency',
      meaning: ['frequency:point', 'frequency:edge'],
      positive: 'FREQUENCY must be above 0 — at 0 Hz there is no cycle, so a delay has no phase angle.',
      placeholder: '1000',
      help: 'The frequency at which the phase relationship is evaluated.',
    },
    {
      key: 'dt',
      name: 'TIME OFFSET Δt',
      quantity: 'time',
      meaning: ['time:delay', 'time:latency:roundtrip', 'time:latency:processing'],
      defaultUnit: 'ms',
      placeholder: '0.5',
      help: 'The arrival-time difference between the two signals.',
    },
    {
      key: 'phi',
      name: 'PHASE ANGLE',
      quantity: 'angle',
      meaning: 'angle:phase',
      signed: true,
      placeholder: '90',
      help: 'Phase offset in degrees at the chosen frequency.',
    },
    {
      key: 'pathDiff',
      name: 'PATH DIFFERENCE',
      quantity: 'length',
      meaning: 'length:pathdiff',
      placeholder: '0.17',
      help: 'How much farther one arrival travels than the other.',
    },
    {
      key: 'temp',
      name: 'AIR TEMPERATURE',
      quantity: 'temperature',
      signed: true,
      ...AIR_TEMP_FIELD,
      placeholder: '20',
      help: 'The air temperature where you are; it sets the speed of sound for converting path difference to time.',
    },
  ],
  functions: [
    {
      key: 'phaseFromTime',
      name: 'Phase from time offset',
      inputs: ['f', 'dt'],
      formula: 'φ = 360 · f · Δt',
      plainFormula: 'The phase equals 360 degrees times the frequency times the time offset.',
      explain:
        'Phase is time offset expressed as a fraction of one cycle, so the same delay is a different number of degrees at every frequency. This gives the phase at a chosen frequency, plus how many whole cycles late the signal is. That phase, different at each frequency, is the reason two arrivals add at one frequency and cancel at another.',
      keySymbols: ['φ', '·', 'f', 'Δ'],
      compute: (v) => {
        const total = 360 * denoise(n(v.f) * n(v.dt));
        const cycles = Math.floor(snapWhole(total / 360));
        return [
          { label: 'PHASE (WRAPPED 0–360°)', value: ((total % 360) + 360) % 360, quantity: 'angle', meaning: 'angle:phase' },
          { label: 'FULL CYCLES LATE', value: cycles, quantity: 'number', chainable: false },
          { label: 'TOTAL PHASE ROTATION', value: total, quantity: 'angle', chainable: false },
        ];
      },
      steps: (v) => {
        const f = n(v.f);
        const dt = n(v.dt);
        const total = 360 * denoise(f * dt);
        return [
          `One cycle at ${fmt(f)} Hz lasts ${fmt(1000 / f)} ms; ${fmt(dt * 1000)} ms is ${fmt(f * dt)} of those cycles.`,
          `φ = 360° × ${fmt(f)} × ${fmt(dt)} s = ${fmt(total)}° total (full cycles: ${fmtInt(Math.floor(snapWhole(total / 360)))}), which leaves ${fmt(((total % 360) + 360) % 360)}°.`,
        ];
      },
    },
    {
      key: 'timeFromPhase',
      name: 'Time offset from phase (reverse)',
      inputs: ['phi', 'f'],
      formula: 'Δt = φ / (360 · f)',
      plainFormula: 'The time offset equals the phase divided by the product of 360 degrees and the frequency.',
      explain:
        'The reverse: the smallest delay that produces a phase reading. Because phase repeats every 360°, a single reading cannot pin down the absolute delay — offsets one full cycle apart look identical, so the true value needs the impulse response or the broadband phase slope.',
      keySymbols: ['Δ', 'φ', '/', '·', 'f'],
      note: 'Cycle ambiguity: phase repeats every 360°, so φ, φ+360°, φ+720°… all fit — a single phase reading cannot pin down the absolute delay.',
      compute: (v) => {
        // Wrapped into 0–360° first (bug pass 2, 2026-09-30): 450° printed a
        // "SMALLEST" offset of 1.25 ms when 0.25 ms fits, and −90° a negative
        // delay. A reading one cycle on (or a lead) is the same reading.
        const dt = wrap360(n(v.phi)) / (360 * n(v.f));
        const cycle = 1 / n(v.f);
        return [
          { label: 'SMALLEST TIME OFFSET', value: dt, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          { label: 'OTHER DELAYS THAT FIT', text: `${fmt((dt + cycle) * 1000)} ms, ${fmt((dt + 2 * cycle) * 1000)} ms … (add ${fmt(cycle * 1000)} ms per hidden cycle)` },
          { label: 'ONE FULL CYCLE AT THIS f', value: cycle, quantity: 'time', unit: 'ms', chainable: false },
        ];
      },
      steps: (v) => {
        const phiIn = n(v.phi);
        const phi = wrap360(phiIn);
        const f = n(v.f);
        const dt = phi / (360 * f);
        return [
          ...(phi !== phiIn ? [`${fmt(phiIn)}° reads the same as ${fmt(phi)}° (whole cycles removed).`] : []),
          `Δt = ${fmt(phi)}° ÷ (360 × ${fmt(f)} Hz) = ${fmt(dt * 1000)} ms — the SMALLEST delay that produces this reading.`,
          `Because phase wraps every ${fmt(1000 / f)} ms at ${fmt(f)} Hz, delays of ${fmt((dt + 1 / f) * 1000)} ms, ${fmt((dt + 2 / f) * 1000)} ms, … read identically; the true offset needs more information (impulse response or broadband phase slope).`,
        ];
      },
    },
    {
      key: 'phaseFromDist',
      name: 'Phase from path difference',
      inputs: ['pathDiff', 'f', 'temp'],
      formula: 'Δt = d / c; φ = 360 · f · Δt',
      plainFormula:
        'The time offset equals the path difference over the speed of sound; the phase is then 360 degrees times the frequency times that offset.',
      explain:
        'Turns an extra path length into a phase angle at a frequency. The longer path adds travel time, and that time becomes a phase angle in degrees at the chosen frequency. It is the geometry behind mic-pair placement: a small change in position changes the phase.',
      keySymbols: ['Δ', '/', 'c', 'φ', '·', 'f'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const dt = n(v.pathDiff) / c;
        const total = 360 * n(v.f) * dt;
        return [
          { label: 'PHASE (WRAPPED 0–360°)', value: ((total % 360) + 360) % 360, quantity: 'angle', meaning: 'angle:phase' },
          { label: 'TIME OFFSET', value: dt, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          { label: 'TOTAL PHASE ROTATION', value: total, quantity: 'angle', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = n(v.pathDiff);
        const dt = d / c;
        const total = 360 * n(v.f) * dt;
        return [
          `The longer path adds ${fmt(d)} m ÷ ${fmt(c)} m/s = ${fmt(dt * 1000)} ms of travel.`,
          `At ${fmt(n(v.f))} Hz: φ = 360° × ${fmt(n(v.f))} × ${fmt(dt)} s = ${fmt(total)}°, i.e. ${fmt(((total % 360) + 360) % 360)}° after wrapping.`,
        ];
      },
    },
    {
      key: 'alignFreqs',
      name: 'Alignment frequencies from a delay',
      inputs: ['dt'],
      formula: 'f₉₀ = 1/(4Δt); f₁₈₀ = 1/(2Δt); f₃₆₀ = 1/Δt',
      plainFormula:
        'The 90-degree frequency is one divided by four times the offset; the 180-degree frequency (first cancellation) is one divided by twice the offset; and the 360-degree frequency is one divided by the offset.',
      explain:
        'This finds the frequencies where a fixed delay lands at key phase angles: quarter cycle, half cycle (first cancellation), and full cycle (back in step, one cycle late). These points repeat up the spectrum, so one fixed delay causes peaks and dips across the whole range. Below the 90° frequency the two arrivals mostly reinforce each other, which makes it the safe zone for summation.',
      keySymbols: ['/', 'Δ', 'x₁'],
      note: 'These repeat: 180° recurs at every odd multiple of f₁₈₀, full cycles at every multiple of f₃₆₀ — one fixed delay causes peaks and dips across the whole spectrum.',
      compute: (v) => {
        const dt = n(v.dt);
        return [
          { label: 'FIRST 90° FREQUENCY', value: 1 / (4 * dt), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'FIRST 180° FREQUENCY (first cancel)', value: 1 / (2 * dt), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'FIRST 360° FREQUENCY (back in step)', value: 1 / dt, quantity: 'frequency', meaning: 'frequency:point' },
        ];
      },
      steps: (v) => {
        const dt = n(v.dt);
        return [
          `An offset of ${fmt(dt * 1000)} ms is a quarter cycle when the period is 4×Δt: f₉₀ = 1 ÷ (4 × ${fmt(dt)}) = ${fmt(1 / (4 * dt))} Hz.`,
          `Half a cycle (cancellation) at f₁₈₀ = 1 ÷ (2 × ${fmt(dt)}) = ${fmt(1 / (2 * dt))} Hz; a full cycle (back in step, one cycle late) at f₃₆₀ = 1 ÷ ${fmt(dt)} = ${fmt(1 / dt)} Hz.`,
          `Below f₉₀ the two arrivals mostly reinforce each other — the practical "safe zone" for summation with this offset.`,
        ];
      },
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 3 · Comb Filter                                                     */
/* ------------------------------------------------------------------ */

/** Zero extra path: the second arrival is in step with the first. */
const NO_COMB_SAME_PATH =
  'With no path difference, there are no comb-filter nulls: the second arrival lands in step with the first and simply adds to it.';
const NO_COMB_NO_DELAY =
  'With no delay, there are no comb-filter nulls: the second arrival lands in step with the first and simply adds to it.';

const WS_COMB: Workspace = {
  id: 'comb',
  name: 'Comb Filter',
  tagline: 'Nulls & peaks from a second arrival',
  section: 'waves',
  intro:
    'Mix a signal with a delayed copy of itself and the spectrum grows evenly spaced peaks and ' +
    'notches — a comb. Enter the delay (or the extra path length) and see exactly where the ' +
    'first null lands and how the whole comb is spaced.',
  whyItMatters:
    'Two arrivals of the same signal — a mic plus a nearby reflection, two mics on one source, ' +
    'two speakers covering one seat — carve this exact comb into the sound. It is the physics ' +
    'behind the "hollow", "phasey" tone of a badly placed mic, and behind sound that changes from seat to seat ' +
    'in overlapping PA coverage. When you find evenly spaced nulls, treat them as a ' +
    'placement problem, not an EQ problem.',
  example:
    'A mic picks up a floor reflection 0.5 ms behind the direct sound. First null = 1/(2 × ' +
    '0.0005) = 1 kHz, with further nulls at 3, 5, 7 kHz… spaced 1/Δt = 2 kHz apart. That evenly ' +
    'notched midrange is unmistakable on a spectrum analyzer — and it moves the moment you ' +
    'raise or angle the mic.',
  mistakes: [
    'EQing against a comb instead of moving the mic: the notches are too narrow, too deep, and too position-dependent for EQ. Moving the mic a few centimeters works better.',
    'Expecting the comb to fade at lower levels: it depends on the ratio between the two arrivals, so turning everything down changes nothing; only the relative level or timing of the second arrival does.',
    'Forgetting that combs move when distances change: a performer leaning toward the stand, or a speaker tilted to a new angle, moves every null — a comb "fixed" for one position returns in another.',
    'Reading comb math as the full story at all frequencies: a reflection weaker than the direct sound produces shallower notches, and absorption makes the second arrival frequency-dependent.',
  ],
  warnings:
    'This models two equal-level, spectrally identical arrivals — the worst case, with nulls of ' +
    'infinite depth. Real reflections arrive quieter and filtered, so real notches are ' +
    'shallower and the peaks smaller than the ideal +6 dB. Path-difference conversion uses the ' +
    'classroom dry-air speed of sound.',
  glossary: ['Comb Filtering', 'Phase', 'Reflection (acoustics)', 'Frequency', 'Delay', 'Interference'],
  fields: [
    {
      key: 'dt',
      name: 'TIME DELAY Δt',
      quantity: 'time',
      meaning: ['time:delay', 'time:latency:roundtrip', 'time:latency:processing'],
      defaultUnit: 'ms',
      placeholder: '0.5',
      help: 'How far behind the direct sound the second arrival lands.',
    },
    {
      key: 'pathDiff',
      name: 'PATH-LENGTH DIFFERENCE',
      quantity: 'length',
      meaning: 'length:pathdiff',
      placeholder: '0.17',
      help: 'Extra distance the second arrival travels (reflected path minus direct path).',
    },
    {
      key: 'temp',
      name: 'AIR TEMPERATURE',
      quantity: 'temperature',
      signed: true,
      ...AIR_TEMP_FIELD,
      placeholder: '20',
      help: 'The air temperature where you are; it sets the speed of sound for converting the path difference to a delay.',
    },
  ],
  functions: [
    {
      key: 'combFromDelay',
      name: 'Comb from time delay',
      inputs: ['dt'],
      formula: 'f null = (2k−1)/(2Δt); f peak = k/Δt; k = 1, 2, 3…; spacing = 1/Δt',
      plainFormula:
        'Nulls fall at odd multiples of one over twice the delay; peaks fall at whole multiples of one over the delay; and the comb spacing is one over the delay.',
      explain:
        'Mixing a signal with a delayed copy carves evenly spaced peaks and notches — a comb. The delay alone sets where the first null lands and how the whole comb is spaced. Shorter delays push the comb higher and space it wider; longer delays crowd it into the low mids. Fix it by moving a mic or speaker, not with EQ.',
      keySymbols: ['/', 'Δ'],
      compute: (v) => {
        const dt = n(v.dt);
        // No delay, no comb (audit R2, 2026-10-23): the same words as a 0 m
        // path difference, never the generic "check for zeros" error.
        if (dt === 0) return [{ label: 'COMB FILTERING', text: NO_COMB_NO_DELAY, refusal: true }];
        return [
          { label: 'FIRST NULL', value: 1 / (2 * dt), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'NULL-TO-NULL SPACING', value: 1 / dt, quantity: 'frequency' },
          { label: 'FIRST PEAK ABOVE 0 Hz', value: 1 / dt, quantity: 'frequency', chainable: false },
        ];
      },
      steps: (v) => {
        const dt = n(v.dt);
        if (dt === 0) return [NO_COMB_NO_DELAY];
        return [
          `The first null sits where ${fmt(dt * 1000)} ms is half a cycle: f = 1 ÷ (2 × ${fmt(dt)} s) = ${fmt(1 / (2 * dt))} Hz.`,
          `Nulls repeat at every odd multiple (${fmt(3 / (2 * dt))} Hz, ${fmt(5 / (2 * dt))} Hz…); peaks at every multiple of 1/Δt = ${fmt(1 / dt)} Hz.`,
          `Shorter delays push the comb higher and space it wider; longer delays crowd it down into the low mids.`,
        ];
      },
      table: (v) => {
        const dt = n(v.dt);
        const rows: string[][] = [];
        for (let k = 0; k < (dt === 0 ? 0 : 8); k++) {
          rows.push([
            `${k + 1}`,
            `${fmt(((2 * k + 1) / (2 * dt)) / 1000)} kHz`,
            `${fmt(((k + 1) / dt) / 1000)} kHz`,
          ]);
        }
        return { title: 'First 8 nulls & peaks', cols: ['#', 'NULL (2k−1)/(2Δt)', 'PEAK k/Δt'], rows };
      },
    },
    {
      key: 'combFromPath',
      name: 'Comb from path-length difference',
      primaryResultLabel: 'FIRST NULL',
      inputs: ['pathDiff', 'temp'],
      formula: 'Δt = d / c; then f null = (2k−1)/(2Δt), k = 1, 2, 3…',
      plainFormula:
        'The delay equals the path difference over the speed of sound; then the nulls fall at odd multiples of one over twice that delay.',
      explain:
        'This finds the same comb from the extra distance a reflection travels, instead of from a delay setting. It converts the path-length difference to a delay, then to the comb’s nulls. Measure the reflection’s EXTRA path — source to surface to mic, minus source to mic — not the surface distance alone.',
      keySymbols: ['Δ', '/', 'c'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const dt = n(v.pathDiff) / c;
        // No extra path, no comb (hunt 7, 2026-10-03 — calc follow-up F4's
        // Reflection Path rule): 0 m printed FIRST NULL and NULL/NULL SPACING
        // as "—" beside a confident 0 ms delay, and a table of "— kHz" rows.
        if (n(v.pathDiff) === 0) {
          return [
            { label: 'EQUIVALENT DELAY', value: 0, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
            { label: 'PATH DIFFERENCE', value: 0, quantity: 'length', chainable: false },
            { label: 'COMB FILTERING', text: NO_COMB_SAME_PATH, refusal: true },
          ];
        }
        return [
          { label: 'EQUIVALENT DELAY', value: dt, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          { label: 'PATH DIFFERENCE', value: n(v.pathDiff), quantity: 'length', chainable: false },
          { label: 'FIRST NULL', value: 1 / (2 * dt), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'NULL-TO-NULL SPACING', value: 1 / dt, quantity: 'frequency' },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = n(v.pathDiff);
        const dt = d / c;
        if (d === 0) return [NO_COMB_SAME_PATH];
        return [
          `The reflected path is ${fmt(d)} m longer; at ${fmt(c)} m/s that is Δt = ${fmt(dt * 1000)} ms.`,
          `First null = 1 ÷ (2 × ${fmt(dt)}) = ${fmt(1 / (2 * dt))} Hz; the comb repeats every ${fmt(1 / dt)} Hz above it.`,
          `Only the reflection’s EXTRA path counts: measure from source to surface to mic, then subtract the direct distance from source to mic. Do not use the surface distance alone.`,
        ];
      },
      table: (v) => {
        const dt = n(v.pathDiff) / speedOfSoundAir(n(v.temp));
        const rows: string[][] = [];
        // No comb at 0 m: no rows, never eight rows of "— kHz".
        for (let k = 0; k < (n(v.pathDiff) === 0 ? 0 : 8); k++) {
          rows.push([
            `${k + 1}`,
            `${fmt(((2 * k + 1) / (2 * dt)) / 1000)} kHz`,
            `${fmt(((k + 1) / dt) / 1000)} kHz`,
          ]);
        }
        return { title: 'First 8 nulls & peaks', cols: ['#', 'NULL', 'PEAK'], rows };
      },
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 4 · Buffer & Round-Trip Latency                                     */
/* ------------------------------------------------------------------ */

const WS_LATENCY: Workspace = {
  id: 'latency',
  name: 'Buffer & Round-Trip Latency',
  tagline: 'Buffers · converters · what the artist feels',
  section: 'digital',
  intro:
    'Every audio interface trades delay against stability: audio is processed in buffers, and each ' +
    'buffer of N samples costs N/sr of time (sr = sample rate). Work out single-buffer latency, then stack the ' +
    'input buffer, output buffer, and any processing to see the real round trip.',
  whyItMatters:
    'A vocalist monitoring through the DAW hears themselves late by the whole round trip — in ' +
    'through the converter and input buffer, through plugins, back out through the output ' +
    'buffer. Somewhere past ~10 ms that starts to feel like singing in a small hard room; past ' +
    '~20 ms, timing falls apart. Knowing the arithmetic tells you whether a smaller buffer, ' +
    'fewer plugins, or direct monitoring is the fix.',
  example:
    'A 128-sample buffer at 48 kHz is 128 ÷ 48000 = 2.67 ms per buffer. With a 128-sample input ' +
    'buffer, a 128-sample output buffer, and 1.5 ms of plugin latency, the round trip is 2.67 + ' +
    '2.67 + 1.5 ≈ 6.8 ms (about 328 samples) — comfortable for most performers. The same setup ' +
    'at a 512-sample buffer balloons past 22 ms.',
  mistakes: [
    'Quoting one-way latency when the artist hears the round trip: "my buffer is only 3 ms" ignores that monitoring passes through BOTH an input and an output buffer plus everything in between.',
    'Forgetting converter latency: AD and DA conversion adds a fixed extra delay (often 0.5–1.5 ms total) that no buffer setting removes — put it in the extra-processing field.',
    'Halving the buffer and expecting exactly half the felt latency: only the buffer share halves; converter and plugin latency stay, so the improvement is always smaller than hoped.',
    'Ignoring plugin latency reports: one look-ahead limiter or linear-phase EQ in the monitor path can add more delay than the whole buffer chain.',
  ],
  warnings:
    'This is the calculated minimum, not a measurement. Real interfaces add driver and ' +
    'safety-buffer overhead the spec sheet may not show, so measured round trips (loopback ' +
    'test) usually exceed this total. When the number matters, measure it: record a click ' +
    'through a physical loopback and read the offset.',
  glossary: ['Latency', 'Buffer', 'Sample Rate', 'Sample', 'Monitoring (audio)', 'Analog-to-digital conversion'],
  fields: [
    {
      key: 'buf',
      name: 'BUFFER SIZE',
      quantity: 'samples',
      integer: true,
      positive: 'BUFFER SIZE must be at least 1 sample — a buffer that holds nothing passes no audio.',
      placeholder: '128',
      help: 'Samples per processing block (32, 64, 128, 256, 512…).',
      warn: { test: (x) => x > 4096, msg: 'Unusually large buffer — typical audio settings are 32–2048 samples.' },
    },
    {
      key: 'sr',
      name: 'SAMPLE RATE',
      quantity: 'samplerate',
      defaultUnit: 'srkhz',
      positive: true,
      placeholder: '48',
      help: 'Samples per second of the session.',
      warn: { test: (x) => x < 8000 || x > 384000, msg: 'Outside the usual audio range (8 kHz – 384 kHz) — check the unit.' },
    },
    {
      key: 'inBuf',
      name: 'INPUT BUFFER',
      quantity: 'samples',
      integer: true,
      placeholder: '128',
      help: 'Buffer on the way IN (capture side).',
    },
    {
      key: 'outBuf',
      name: 'OUTPUT BUFFER',
      quantity: 'samples',
      integer: true,
      placeholder: '128',
      help: 'Buffer on the way OUT (playback side) — often equal to the input buffer.',
    },
    {
      key: 'proc',
      name: 'EXTRA PROCESSING',
      quantity: 'time',
      meaning: 'time:latency:processing',
      defaultUnit: 'ms',
      placeholder: '1.5',
      help: 'Converters + plugin/DSP latency in the monitor path (0 if none).',
    },
    {
      key: 'smp',
      name: 'SAMPLES',
      quantity: 'samples',
      meaning: 'samples',
      placeholder: '328',
      help: 'A sample count to convert to time.',
    },
    {
      key: 't',
      name: 'TIME',
      quantity: 'time',
      meaning: 'time',
      defaultUnit: 'ms',
      placeholder: '6.8',
      help: 'A time to convert to samples.',
    },
  ],
  functions: [
    {
      key: 'bufLatency',
      name: 'Latency of one buffer',
      inputs: ['buf', 'sr'],
      formula: 't = N / sr',
      plainFormula: 'The buffer latency equals the buffer size in samples divided by the sample rate.',
      explain:
        'Audio is processed in buffers, and each buffer of N samples adds a delay of N divided by the sample rate. This gives that single-buffer delay and how many buffers the computer fills per second — smaller buffers mean less delay, but the computer has less time to fill each one, so clicks and dropouts in the sound are more likely.',
      keySymbols: ['/'],
      compute: (v) => {
        const t = n(v.buf) / n(v.sr);
        return [
          { label: 'BUFFER LATENCY', value: t, quantity: 'time', meaning: 'time:latency:buffer', unit: 'ms' },
          { label: 'BUFFERS PER SECOND', value: 1 / t, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const N = n(v.buf);
        const sr = n(v.sr);
        return [
          `t = ${fmtCount(N)} samples ÷ ${fmt(sr)} Hz = ${fmt((N / sr) * 1000)} ms per buffer.`,
          `The computer fills ${fmt(sr / N)} of these buffers every second — smaller buffers mean less delay, but the computer has less time to fill each one, so clicks and dropouts in the sound are more likely.`,
        ];
      },
    },
    {
      key: 'roundTrip',
      name: 'Round-trip monitoring latency',
      inputs: ['inBuf', 'outBuf', 'proc', 'sr'],
      formula: 't rt = N in/sr + N out/sr + t proc',
      plainFormula:
        'The round-trip latency equals the input buffer over the sample rate, plus the output buffer over the sample rate, plus the extra processing time.',
      explain:
        'This is the delay a performer monitoring through the DAW actually feels. The sound goes in through the converter and input buffer, through any plugins, and back out through the output buffer. Past about 10 ms it feels like a small hard room; past 20 ms, timing falls apart. It shows whether a smaller buffer, fewer plugins, or direct monitoring is the fix.',
      keySymbols: ['/'],
      compute: (v) => {
        const sr = n(v.sr);
        const tin = n(v.inBuf) / sr;
        const tout = n(v.outBuf) / sr;
        const rt = tin + tout + n(v.proc);
        return [
          { label: 'ROUND-TRIP LATENCY', value: rt, quantity: 'time', meaning: 'time:latency:roundtrip', unit: 'ms' },
          { label: 'ROUND-TRIP IN SAMPLES', value: rt * sr, quantity: 'samples', chainable: false },
          // Calc accuracy audit (2026-10-04): this read "ONE-WAY (INPUT SIDE)"
          // = input buffer + HALF the processing time — a 50/50 split of the
          // converter and plugin time with nothing behind it. The input buffer
          // alone is the figure the arithmetic actually knows.
          { label: 'INPUT BUFFER ALONE', value: tin, quantity: 'time', unit: 'ms', chainable: false },
          { label: 'INPUT / OUTPUT / PROCESSING', text: `${fmt(tin * 1000)} ms + ${fmt(tout * 1000)} ms + ${fmt(n(v.proc) * 1000)} ms` },
        ];
      },
      steps: (v) => {
        const sr = n(v.sr);
        const tin = n(v.inBuf) / sr;
        const tout = n(v.outBuf) / sr;
        const rt = tin + tout + n(v.proc);
        return [
          `Input buffer: ${fmtCount(n(v.inBuf))} ÷ ${fmt(sr)} = ${fmt(tin * 1000)} ms. Output buffer: ${fmtCount(n(v.outBuf))} ÷ ${fmt(sr)} = ${fmt(tout * 1000)} ms.`,
          `Round trip = ${fmt(tin * 1000)} + ${fmt(tout * 1000)} + ${fmt(n(v.proc) * 1000)} ms processing = ${fmt(rt * 1000)} ms (${fmtCount(rt * sr)} samples).`,
          `This is what a performer monitoring through the DAW actually feels — roughly like hearing their own voice from ${fmt(rt * speedOfSoundAir(20))} m away (sound in air at 20 °C).`,
        ];
      },
    },
    {
      key: 'smpToMs',
      name: 'Milliseconds from samples',
      inputs: ['smp', 'sr'],
      formula: 't = N / sr',
      plainFormula: 'The time equals the number of samples divided by the sample rate.',
      explain:
        'Converts a sample count to milliseconds, so you can read a plugin’s reported delay, a region offset, or a loopback measurement as a time.',
      keySymbols: ['/'],
      compute: (v) => [
        { label: 'TIME', value: n(v.smp) / n(v.sr), quantity: 'time', meaning: 'time:latency', unit: 'ms' },
      ],
      steps: (v) => [
        `t = ${fmtCount(n(v.smp))} samples ÷ ${fmt(n(v.sr))} Hz = ${fmt((n(v.smp) / n(v.sr)) * 1000)} ms.`,
      ],
    },
    {
      key: 'msToSmp',
      name: 'Samples from milliseconds (reverse)',
      inputs: ['t', 'sr'],
      formula: 'N = t · sr',
      plainFormula: 'The number of samples equals the time times the sample rate.',
      explain:
        'The reverse: a delay time as a sample count, with the nearest whole sample — for setting sample-based delays or lining up regions on the grid.',
      keySymbols: ['·'],
      compute: (v) => {
        const N = denoise(n(v.t) * n(v.sr));
        return [
          { label: 'EXACT SAMPLES', value: N, quantity: 'samples', meaning: 'samples:latency' },
          { label: 'NEAREST WHOLE SAMPLE', text: `${fmtInt(N)} sample${fmtInt(N) === '1' ? '' : 's'}` }, // fmtInt: NaN/∞ read as — (bug hunt 2026-09-29)
        ];
      },
      steps: (v) => [
        `N = ${fmt(n(v.t) * 1000)} ms × ${fmt(n(v.sr))} Hz = ${fmtSamples(denoise(n(v.t) * n(v.sr)))} samples.`,
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 5 · FFT & Frequency Resolution                                      */
/* ------------------------------------------------------------------ */

const WS_FFT: Workspace = {
  id: 'fft',
  name: 'FFT & Frequency Resolution',
  tagline: 'Bin spacing · window length · the time–frequency tradeoff',
  section: 'digital',
  intro:
    'An FFT (fast Fourier transform) splits the spectrum into evenly spaced slots called bins: spacing = sample rate ÷ FFT size. The ' +
    'price of finer bins is a longer analysis window — you cannot have sharp frequency detail ' +
    'and sharp timing from the same transform. Calculate this tradeoff in both directions.',
  whyItMatters:
    'Every analyzer, tuner, or spectral plugin that uses an FFT has this tradeoff. If your RTA (real-time analyzer) cannot tell ' +
    '41 Hz (low E) from 44 Hz, the FFT is too short — but stretching it far enough to resolve ' +
    'them means each display frame averages over a longer slice of time, smearing fast events. ' +
    'To read an analyzer well, first know whether its settings favor sharp frequency detail or sharp timing.',
  example:
    'A 4096-point FFT at 48 kHz: bin spacing = 48000 ÷ 4096 ≈ 11.7 Hz, window = 4096 ÷ 48000 ≈ ' +
    '85.3 ms. To separate bass notes 5 Hz apart, aim for bins about half the gap (2.5 Hz): ' +
    'N = 48000 ÷ 2.5 = 19200 points — next power of two 32768, giving 1.46 Hz bins but a 683 ms ' +
    'window: fine for a sustained note, hopeless for a drum fill.',
  mistakes: [
    'Expecting fine low-frequency resolution from short windows: a 1024-point FFT at 48 kHz has ~47 Hz bins — the entire bottom octave of a bass lands in one or two bins.',
    'Reading bin spacing as measurement accuracy: software can estimate where a peak falls between bins far more precisely (interpolation), and a bin value is energy over the whole window, not an instantaneous reading.',
    'Forgetting the window function: Hann, Blackman and similar windows widen each bin’s effective bandwidth by roughly 1.5–2×, so two tones one bin apart still merge.',
    'Assuming more points always helps: past the length of the sound itself, longer FFTs just analyze more silence (or more room decay) around the event.',
  ],
  warnings:
    'Bin spacing sr/N is the raw transform grid. The effective resolution is worse: window ' +
    'functions widen each bin\'s bandwidth (Hann ≈ 1.5 bins ENBW, equivalent noise bandwidth); real analyzers also overlap, ' +
    'average, and interpolate on top of it. Treat these numbers as the grid an analyzer is ' +
    'built on, not the precision of what it displays.',
  glossary: ['FFT', 'Sample Rate', 'Frequency', 'Nyquist Frequency', 'Spectrum', 'Window function'],
  fields: [
    {
      key: 'N',
      name: 'FFT SIZE',
      quantity: 'samples',
      integer: true,
      placeholder: '4096',
      help: 'Points in the transform — usually a power of two (1024, 4096, 16384…).',
      warn: {
        test: (x) => x >= 2 && Math.abs(Math.log2(x) - Math.round(Math.log2(x))) > 1e-9,
        msg: 'Not a power of two — most FFT implementations expect one (the math here still holds).',
      },
    },
    {
      key: 'sr',
      name: 'SAMPLE RATE',
      quantity: 'samplerate',
      defaultUnit: 'srkhz',
      positive: true,
      placeholder: '48',
      help: 'Samples per second feeding the FFT.',
      warn: { test: (x) => x < 8000 || x > 384000, msg: 'Outside the usual audio range (8 kHz – 384 kHz) — check the unit.' },
    },
    {
      key: 'fInterest',
      name: 'FREQUENCY OF INTEREST',
      quantity: 'frequency',
      meaning: ['frequency:point', 'frequency:edge'],
      placeholder: '100',
      help: 'A frequency whose cycles you want to count inside the analysis window.',
    },
    {
      key: 'df',
      name: 'TARGET RESOLUTION Δf',
      quantity: 'frequency',
      placeholder: '5',
      help: 'The bin spacing you need — to separate two notes, about a half to a third of the gap between them.',
    },
  ],
  functions: [
    {
      key: 'resFromSize',
      name: 'Resolution from FFT size',
      inputs: ['N', 'sr', 'fInterest'],
      formula: 'Δf = sr / N; T = N / sr; cycles = f · N / sr',
      plainFormula:
        'The bin spacing equals the sample rate over the FFT size; the window duration equals the FFT size over the sample rate; and the cycles in the window equal the frequency times the FFT size over the sample rate.',
      explain:
        'An FFT chops the spectrum into evenly spaced bins — spacing is sample rate over FFT size — while looking at one window of signal that is FFT-size samples long. This calculation also counts how many cycles of a frequency fit in the window, since the FFT needs about one full cycle before it can show where that frequency sits.',
      keySymbols: ['Δ', '/', '·', 'f'],
      compute: (v) => {
        const N = n(v.N);
        const sr = n(v.sr);
        // A 0-point FFT / 0 Hz rate is no transform (bug pass 3, 2026-09-30):
        // it printed a confident "WINDOW DURATION 0 ms" beside a "—" bin.
        if (!(N > 0) || !(sr > 0)) throw new Error('FFT size and sample rate must be greater than zero');
        return [
          { label: 'BIN SPACING', value: sr / N, quantity: 'frequency' },
          { label: 'WINDOW DURATION', value: N / sr, quantity: 'time', meaning: 'time:window', unit: 'ms' },
          { label: 'CYCLES OF YOUR FREQUENCY IN THE WINDOW', value: (n(v.fInterest) * N) / sr, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const N = n(v.N);
        const sr = n(v.sr);
        const f = n(v.fInterest);
        return [
          `Bin spacing Δf = ${fmt(sr)} Hz ÷ ${fmtCount(N)} points = ${fmt(sr / N)} Hz between bins.`,
          `The transform looks at ${fmtCount(N)} ÷ ${fmt(sr)} = ${fmt((N / sr) * 1000)} ms of signal at a time.`,
          `${fmt(f)} Hz completes ${fmt((f * N) / sr)} cycles inside that window — the FFT needs about one full cycle or more in the window before it can show where that frequency sits.`,
        ];
      },
    },
    {
      key: 'sizeFromRes',
      name: 'FFT size for a target resolution (reverse)',
      inputs: ['df', 'sr'],
      formula: 'N = sr / Δf',
      plainFormula: 'The FFT size equals the sample rate divided by the target bin spacing.',
      explain:
        'The reverse: the FFT length that gives a target bin spacing (to split two close tones, plan on the tones landing two or three bins apart). Most FFT tools use powers of two, so it rounds up — buying finer bins at the cost of a longer window. Check that the sound you are analyzing lasts at least that long.',
      keySymbols: ['/', 'Δ'],
      // Coarser than half the sample rate is no FFT (audit R2, 2026-10-23): a
      // 5 MHz spacing at 48 kHz printed a "0.0096 samples" FFT and 1 point.
      refuse: (v) => {
        const sr = n(v.sr);
        const df = n(v.df);
        return sr > 0 && df > sr / 2
          ? `At ${fmt(sr / 1000)} kHz the coarsest bin spacing is ${fmt(sr / 2000)} kHz (a 2-point FFT) — ask for a spacing of half the sample rate or less.`
          : null;
      },
      compute: (v) => {
        const sr = n(v.sr);
        const df = n(v.df);
        // Δf = 0 asked for an infinite FFT (bug pass 3, 2026-09-30): the rows
        // read "— points" beside a confident "ACTUAL RESOLUTION 0 Hz".
        if (!(df > 0) || !(sr > 0)) throw new Error('resolution and sample rate must be greater than zero');
        const N = sr / df;
        const pow2 = Math.pow(2, Math.ceil(Math.log2(Math.max(1, snapWhole(N)))));
        return [
          // A size is a whole number of points: the smallest one that reaches Δf.
          { label: 'MINIMUM FFT SIZE', value: Math.ceil(snapWhole(N)), quantity: 'samples', chainable: false },
          { label: 'NEXT POWER OF TWO', text: `${fmtInt(pow2)} points` },
          { label: 'ACTUAL RESOLUTION AT THAT SIZE', value: sr / pow2, quantity: 'frequency' },
          { label: 'WINDOW AT THAT SIZE', value: pow2 / sr, quantity: 'time', meaning: 'time:window', unit: 'ms' },
        ];
      },
      steps: (v) => {
        const sr = n(v.sr);
        const df = n(v.df);
        const N = sr / df;
        const pow2 = Math.pow(2, Math.ceil(Math.log2(Math.max(1, snapWhole(N)))));
        return [
          Number.isInteger(snapWhole(N))
            ? `N = ${fmt(sr)} Hz ÷ ${fmt(df)} Hz = ${fmtCount(N)} points minimum.`
            : `N = ${fmt(sr)} Hz ÷ ${fmt(df)} Hz = ${fmt(N, 6)}, so at least ${fmtInt(Math.ceil(snapWhole(N)))} points.`,
          `Most FFTs use a power of two, so round UP to ${fmtInt(pow2)}: actual spacing = ${fmt(sr)} ÷ ${fmtInt(pow2)} = ${fmt(sr / pow2)} Hz, and the window is ${fmt((pow2 / sr) * 1000)} ms.`,
          `Rounding up buys finer bins at the cost of a longer window — check that the sound you are analyzing lasts at least that long.`,
        ];
      },
    },
    {
      key: 'tradeoff',
      name: 'Time–frequency tradeoff at a glance',
      inputs: ['N', 'sr'],
      formula: 'Δf · T = 1  (since Δf = sr/N and T = N/sr)',
      plainFormula:
        'The bin spacing times the window duration always equals one, because the spacing is the sample rate over the FFT size and the window is its inverse.',
      explain:
        'Sharper frequency detail needs a longer window, which smears timing by the same factor. The FFT size only sets the balance between the two — you cannot have both sharp frequency and sharp timing from one transform.',
      keySymbols: ['Δ', '·', '/'],
      note: 'The product of bin spacing and window length is always exactly 1 — improving one side worsens the other by the same factor.',
      compute: (v) => {
        const N = n(v.N);
        const sr = n(v.sr);
        // Same guard as resFromSize (bug pass 3): "With 0 points … — Hz apart".
        if (!(N > 0) || !(sr > 0)) throw new Error('FFT size and sample rate must be greater than zero');
        const df = sr / N;
        const T = N / sr;
        return [
          { label: 'BIN SPACING', value: df, quantity: 'frequency' },
          { label: 'WINDOW DURATION', value: T, quantity: 'time', meaning: 'time:window', unit: 'ms' },
          {
            label: 'THE TRADEOFF',
            text:
              `With ${fmtCount(N)} points at ${fmt(sr)} Hz, the bins sit ${fmt(df)} Hz apart and you ` +
              `average ${fmt(T * 1000)} ms of time per frame. Double N for ${fmt(df / 2)} Hz bins and you ` +
              `average ${fmt(T * 2000)} ms; halve N for ${fmt(T * 500)} ms frames and the bins widen to ${fmt(df * 2)} Hz.`,
          },
        ];
      },
      steps: (v) => {
        const N = n(v.N);
        const sr = n(v.sr);
        return [
          `Δf = ${fmt(sr)} ÷ ${fmtCount(N)} = ${fmt(sr / N)} Hz; T = ${fmtCount(N)} ÷ ${fmt(sr)} = ${fmt((N / sr) * 1000)} ms.`,
          `Δf × T = ${fmt((sr / N) * (N / sr))} — always exactly 1. Finer frequency detail costs timing, and finer timing costs frequency detail. The FFT size only sets the balance between the two.`,
        ];
      },
    },
  ],
};

export const WORKSPACES_TIME: Workspace[] = [WS_DISTDELAY, WS_PHASE, WS_COMB, WS_LATENCY, WS_FFT];
