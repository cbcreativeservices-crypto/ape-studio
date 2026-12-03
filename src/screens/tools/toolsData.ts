/**
 * Measurement & Analysis tools — catalog + educational copy (Booth 2026-07-09v).
 * Content distilled from AUDIO_MEASUREMENT_TOOLS_RESEARCH_2026_07_09_v1.md
 * (functional spec §2–§6). MVP = hub + info screens ONLY: the live measurement
 * engine is a native DSP module (Spike 0 in the companion tech report) that
 * needs its own ruling + a new EAS dev build — no fake meters in the meantime
 * (spec §1.7: no decorative elements that resemble meters).
 */
import type { GlassTint } from '../../components/GlassButton';

/**
 * DESIGN NOTE — tool depth (Booth 2026-07-18): the glossary goes deep into the
 * details of sounds, tools and measurement, so every tool we build here should
 * go equally deep — and, wherever possible, SHOW and DEMONSTRATE the glossary
 * terms it embodies (e.g. the RTA demonstrating octave banding/averaging/
 * windowing; the tuner demonstrating pitch, cents, temperament, beat frequency).
 * When designing a tool, sweep the glossary for its related terms and treat
 * "can this tool demonstrate that term?" as part of the spec.
 */
export type ToolKey =
  | 'spl'
  | 'rta'
  | 'waveform'
  | 'spectrogram'
  | 'rt60'
  | 'signalgen'
  | 'hzcounter' // 'tuner' merged INTO 'hzcounter' — "Frequency Counter & Tuner" (spec of record 2026-07-23: ~90% shared engine)
  | 'multimeter'; // Pro Audio MultiMeter (Mono) — all-in-one live meter (owner spec 2026-07-29)

export type ToolDef = {
  key: ToolKey;
  num: number;
  name: string;
  subtitle?: string;
  tint: GlassTint;
  /** One-paragraph plain-English purpose (functional spec §x.1). */
  purpose: string;
  /** "What it measures" bullets (§x.2). */
  measures: string[];
  /** "What it does NOT measure" bullets (§x.2) — integrity-first, per spec. */
  notMeasures: string[];
  /** Makes a signal rather than reading one: the info page lists what it
   *  produces, not what it measures. */
  signalSource?: boolean;
  /** Placeholder tool — catalogued + info screen live, engine not yet specced. */
  planned?: boolean;
};

export const TOOLS: ToolDef[] = [
  {
    key: 'spl',
    num: 1,
    name: 'SPL Reference Meter',
    subtitle: 'Peak / RMS Meter',
    tint: 'orange',
    purpose:
      'Approximate acoustic sound-pressure level (dB SPL) for room, monitor and live-sound level checks — alongside digital peak/RMS metering (dBFS), so the difference between acoustic level and digital level becomes second nature.',
    measures: [
      'Approximate sound pressure at the microphone position (dB SPL, A/C/Z weighting, Fast/Slow)',
      'Digital peak level of the captured stream (dBFS, with peak-hold)',
      'Digital RMS level over a defined window (dBFS)',
    ],
    notMeasures: [
      'Loudness in LUFS',
      'Certified / legal sound levels (this is not an IEC 61672 Class 1/2 instrument)',
      'Levels at positions other than the microphone',
      'Frequency content (that is the RTA)',
      'Hearing damage — it informs, it does not diagnose',
    ],
  },
  {
    key: 'rta',
    num: 2,
    name: 'Spectrum Analyzer / RTA',
    tint: 'blue',
    purpose:
      'Shows how signal energy is distributed across frequency in real time — connect what you hear to where it lives spectrally: ringing identification, tonal-balance study, noise hunting, EQ regions. A seeing tool, not a judging tool.',
    measures: [
      'Short-term energy vs frequency (windowed FFT on a log-frequency axis)',
      'Fractional-octave RTA bands (1/1, 1/3 and 1/6 octave — pink noise reads flat)',
      'Peak-hold per band/bin',
    ],
    notMeasures: [
      'Mix quality',
      "The room's true transfer function (a single-mic RTA mixes source, room and position together)",
      'Phase or time-of-arrival',
      'Loudness',
      'How to EQ a room — it cannot tell you that by itself',
    ],
  },
  {
    key: 'waveform',
    num: 3,
    name: 'Waveform Viewer',
    tint: 'teal',
    purpose:
      'Amplitude versus time — the time-domain shape of audio. Read transients, dynamics, silence, clipping, symmetry and stereo relationships, and learn what a waveform can and cannot tell you.',
    measures: [
      'Amplitude vs time (min/max peak envelope with RMS energy band)',
      'Peak levels in dBFS over any selection',
      'Clipped-sample runs, marked on the timeline',
      'Channel symmetry / L-R differences',
    ],
    notMeasures: [
      'Perceived loudness — waveform height is not LUFS and not SPL',
      'Frequency content (a dense waveform could be bass or noise)',
      'Phase relationships beyond gross L/R visual comparison',
    ],
  },
  {
    key: 'spectrogram',
    num: 4,
    name: 'Spectrogram',
    tint: 'purple',
    purpose:
      'Frequency content over time — a moving picture of the spectrum. See melody vs harmonics, sibilance, hum, noise floors, transients vs sustains — and the fundamental trade-off between time resolution and frequency resolution.',
    measures: [
      'Time–frequency energy distribution (STFT: time → horizontal, frequency → vertical, color = dB)',
      'When each frequency happened — which neither the RTA nor the waveform can show',
    ],
    notMeasures: [
      'Musical importance — what you see may not be audible, and what you hear may not matter',
      'Exact levels (reading color is only precise to a few dB)',
      'Phase or loudness',
      'Anything below the selected display floor',
    ],
  },
  {
    key: 'rt60',
    num: 5,
    name: 'RT60 / Reverb Decay',
    tint: 'green',
    purpose:
      'Estimates how long sound takes to decay in a room (reverberation time) — and teaches the measurement discipline around it: why RT60 is frequency-dependent, why noise floors limit what you can measure, and how professionals qualify a measurement before trusting it.',
    measures: [
      'Room decay time per octave band (125 Hz–4 kHz), from the Schroeder decay curve',
      'T20/T30 line fits extrapolated to RT60 — always labeled with the method used',
      'Per-band confidence from fit quality and available signal-to-noise',
    ],
    notMeasures: [
      '"Room quality" as a single number',
      'Frequency response',
      'Echoes / flutter as such',
      'Absorption coefficients',
      "An instrument's own decay — a piano note dying away is not RT60",
    ],
  },
  {
    key: 'signalgen',
    num: 6,
    name: 'Tone / Noise Generator',
    subtitle: 'Test-Signal Source',
    tint: 'gold',
    signalSource: true,
    purpose:
      'Produces reference test signals — sine tones, sweeps, and pink/white noise — for checking systems, exciting rooms alongside the RTA, finding resonances, and ear training. A signal SOURCE, not a measurement tool.',
    measures: [
      'Sine tones at a chosen frequency and level',
      'Pink and white noise (pink reads flat on the RTA)',
      'Frequency sweeps for resonance and response checks',
    ],
    notMeasures: [
      'Measure anything — it is a signal SOURCE, not a meter',
      'Tell you your system’s response (pair it with the RTA or SPL meter for that)',
    ],
  },
];

// Frequency Counter & Tuner — MERGED tool (spec of record 2026-07-23: counter
// and tuner share ~90% of one frequency-estimation engine, so they ship as one
// dashboard tool with modes). The TAP mode needs NO native engine (pure event
// timing) and is live now; Sound (mic), Light-Pulse (camera), and Tuner modes
// still need the measurement engine. Its own screen (FrequencyCounterScreen)
// renders the modes + results, so this catalog entry exists mainly for the hub
// tile and the shared honesty copy.
TOOLS.push({
  key: 'hzcounter',
  num: 7,
  // Tuner first (owner 2026-11-20): the hub tile, the tool's own screen and
  // its Learn / Demo / Saved headers all read it this way.
  name: 'Tuner & Frequency Counter',
  subtitle: 'Pitch Tuner · Hz Counter',
  tint: 'teal',
  purpose:
    'Estimates how often something repeats — a steady sound, a flickering light, or an event you tap along with — and shows it as frequency (Hz), period, and tempo (BPM). In Tuner mode the same engine interprets that frequency musically: note name, octave, and cents against a selectable A4 reference. Frequency is the measurement; pitch is the musical interpretation.',
  measures: [
    'Frequency in hertz (Hz) of a steady, repeating sound, light, or tapped event',
    'Cycles or events per second, and the period in milliseconds',
    'Beats per minute (BPM) when the rate is musical',
    'Measurement stability, with the minimum and maximum readings',
    'Tuner mode: note name + octave of a sustained, mostly-monophonic note, and its deviation in cents from a selectable A4 reference (e.g. 440/442 Hz)',
  ],
  notMeasures: [
    'Calibrated, laboratory-grade frequency — readings are estimates',
    'Several simultaneous frequencies at once (it tracks one dominant rate)',
    'Chords or dense polyphonic material (single dominant pitch only)',
    'Loudness, level, spectral content, or timbre — two instruments on the same note read identically',
  ],
});

// Pro Audio MultiMeter (Mono) — owner spec 2026-07-29: the all-in-one live
// meter (status bar + spectrum/FFT overlay + spectrogram + oscilloscope +
// frequency/note + smart detection + snapshot). Like the Frequency Counter it
// has its own full screen (MultiMeterScreen) and skips ToolInfo — this catalog
// entry backs the hub tile, the library, and the shared honesty copy.
TOOLS.push({
  key: 'multimeter',
  num: 8,
  name: 'Pro Audio MultiMeter',
  subtitle: 'All-In-One Live Meter · Mono',
  tint: 'steel',
  purpose:
    'Every meter on one screen: weighted level with peak/RMS and peak hold, a 61-band (1/6-octave) spectrum ' +
    'with a fine FFT overlay and cursor, a scrolling spectrogram, a live oscilloscope, dominant ' +
    'frequency with musical note and cents, and smart detection of likely signal conditions ' +
    '(hum, clipping, feedback onset, rumble). One tap saves the whole state as a snapshot. ' +
    'Levels read as estimated dB SPL (A- or C-weighted) from an uncalibrated phone microphone, with raw dBFS a tap away — a seeing instrument, not a certified meter.',
  measures: [
    'Weighted level (A- or C-weighted Fast) as estimated dB SPL, plus digital peak/RMS and peak hold',
    'Energy per 1/6-octave band plus a fine FFT spectrum overlay with a tap/drag cursor',
    'Frequency content over time (compact scrolling spectrogram)',
    'Amplitude vs time with clipping markers (compact oscilloscope)',
    'Dominant frequency, musical note and cents deviation (A4 = 440 Hz)',
    'Likely signal conditions — AC hum (50 or 60 Hz family), supply buzz at twice the line frequency (100 or 120 Hz), pink-noise character, clipping, possible mic overload, feedback onset, LF rumble, narrowband whistle',
  ],
  notMeasures: [
    'Certified dB SPL — the levels are ESTIMATES from an uncalibrated phone microphone',
    'Certified or legal sound levels (not an IEC 61672 instrument)',
    'Guaranteed diagnoses — detections are likely conditions inferred from the signal, never certainties',
    'CPU load or microphone input gain — the app can’t read them, so they are not shown',
    'Stereo relationships (this meter is mono)',
  ],
});

export const toolByKey = (key: ToolKey): ToolDef => TOOLS.find((t) => t.key === key)!;

/**
 * Speaker / output honesty copy for the SIGNAL SOURCE (rulings round
 * 2026-12-02, tools R1). The Tone / Noise Generator uses no microphone, so its
 * info page printed microphone limits that had nothing to do with it. These are
 * the limits of what it plays THROUGH. Facts behind each line:
 *  1. phone micro-speakers reproduce little below ~300 Hz (speakerSafety.ts).
 *  2. the built-in-speaker protection is the 150 Hz high-pass in
 *     speakerSafety.ts (SPEAKER_HPF_HZ); the native generator HPF (engine >= 4)
 *     is route-aware and bypassed on every other output (headphones,
 *     Bluetooth, USB, line-out). (The generator's
 *     SPEAKER HPF status row is __DEV__-only, so the copy does not point at it.)
 *  3. an overdriven small driver distorts — it adds harmonics.
 *  4. dBFS is digital level; acoustic level depends on everything after it.
 *  5. top-octave roll-off of small drivers + age-related high-frequency loss.
 *  6. Bluetooth audio adds codec/buffer latency (commonly 0.1–0.3 s).
 */
export const OUTPUT_LIMITS = [
  'A phone’s built-in speaker is tiny. It plays very little below about 300 Hz, so low tones and the bottom of a sweep can sound weak or silent even though the app is making them.',
  'To protect that speaker, the app turns down the lowest frequencies (below about 150 Hz) when sound plays through it. Through headphones, a cable or Bluetooth it does not, so the low end is not turned down there.',
  'Played too loud, a small speaker distorts: it adds extra frequencies the generator never made. If a pure tone starts to sound buzzy or rough, turn it down.',
  'The LEVEL number (dBFS) is the digital level inside the phone, not how loud the sound is in the room. The volume setting, the phone’s own sound processing and whatever you plug in all change that.',
  'Very high tones are limited too. Many small speakers fade above about 15 kHz, and many people, especially adults, cannot hear that high, so a high tone can be playing even when you hear nothing.',
  'Bluetooth speakers and headphones add a delay, often a tenth of a second or more. Use a wired connection for timing and delay checks.',
];

/** Shared phone-mic honesty copy (functional spec §1.4) — shown on every
 *  MEASURING tool (the signal source shows OUTPUT_LIMITS instead). */
export const MIC_LIMITS = [
  'Built-in phone mics are usably flat only ~100 Hz–8 kHz; response rolls off below and gets irregular above ~10 kHz',
  'Usable window is roughly ~30–35 dB SPL (self-noise) up to ~100–120 dB SPL (overload)',
  'Two phones of the same model can differ by several dB',
  'A case or a finger over the mic port silently ruins measurements',
  'Uncalibrated readings are always APPROXIMATE and labeled so',
];

/**
 * Status note (tech report §0/§2.3): the engine is a native module, not yet built.
 *
 * ⚠️ Use this ONLY where the audio engine is genuinely what is missing. The
 * Frequency Counter's Light-Pulse mode needs the CAMERA module, and printing
 * this note there told a user the measurement engine was absent on a screen
 * whose Sound and Tuner modes were running off it. See CAMERA_NOTE below.
 */
export const ENGINE_NOTE =
  'This version of the app can’t read the microphone yet, so no readings are shown — we never show made-up numbers. Update the app to use this tool.';

/** The CAMERA half of the same story — Light-Pulse only. */
export const CAMERA_NOTE_TITLE = 'LIGHT-PULSE MODE ISN’T AVAILABLE HERE YET';
export const CAMERA_NOTE =
  'This version of the app can’t use the camera for Light-Pulse yet. The Sound, Tuner and Tap modes work fully; update the app to use Light-Pulse.';
