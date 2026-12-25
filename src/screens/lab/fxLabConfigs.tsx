/**
 * fxLabConfigs — the 12 effect lab screens as FxLabScreen configs (v4 MASTER
 * §7 Labs 1–10, 12, 15). Each config is tuned for ONE thing: making its
 * concept visually unmistakable.
 *
 *   EQ          → the response curve (boost/cut/Q made visible)
 *   Delay       → the echo timeline (spacing = time, decay = feedback)
 *   Reverb      → the decay slope (RT60 is a TIME — where it crosses −60)
 *   Chorus      → dense fine comb + sweep range (long delay → close notches)
 *   Flanger     → wide comb sweeping (short delay → spread notches, the jet)
 *   Phaser      → few UNEVEN notches (the defining contrast vs flanger)
 *   Compression → transfer curve + LIVE measured GR
 *   Gate        → transfer curve with the floor + LIVE GR
 *   Limiter     → the hard ceiling + LIVE GR
 *   Distortion  → the reshaped wave (odd vs even asymmetry visible)
 *   Phase       → Lissajous + correlation (polarity vs phase)
 *   Stereo      → Lissajous + correlation (width, mono safety)
 *
 * Param values are conventional teaching points (guided-lesson content covers
 * the full ranges); every row long-presses into its control's lesson.
 *
 * ANIMATION (visual standards 2026-07-29): every config also authors `anim` —
 * the mapping from the CURRENT param values to its fxAnim signal-flow model
 * (the Skia animated hero: input wave → effect stage → transformed output).
 * The mapping hands over the SAME values that drive the DSP; the per-effect
 * transformation math lives in fxAnim (mirroring fxViz). On pre-Skia clients
 * the static heroes below render alone, exactly as before.
 *
 * RACK UNIT (2026-08-23): every config now also declares its faceplate —
 * exactly ONE param carries `fader` (the continuous teaching parameter the
 * lane pre-binds; range spans the taught chips), `bezel` names the legend
 * cells riding the display, `short` compacts dock-key labels, and configs
 * with >4 params fold 2–3 interacting ones into a `dockGroups` tray so the
 * dock stays ≤5 keys.
 */
import { FX, FX_PARAM, EQ_BAND_TYPES, GEN_MODES } from '../../../modules/ape-dsp';
import {
  ResponseCurveGraph,
  TransferCurveGraph,
  WaveshapeGraph,
  EchoTimelineGraph,
  DecayCurveGraph,
  DECAY_SPAN_S,
  LissajousGraph,
  STEREO_TEST_LR_RAD,
  eqResponseDb,
  combResponseDb,
  type EqBandSpec,
} from '../../features/lab/fxViz';
import type { CheckSpec } from './foundations/bits';
import { FxLabScreen, type FxLabConfig, type FxSourceSpec } from './FxLabScreen';
import type { DynSignal, FxSrc } from './fxAnim';
import { eqBandMarkHz } from './fxEqCurve';
import { distFaintCaption } from './fxDistCaption';
import { fmt2sig, snap2sig } from '../../features/lab/sliderMaps';
import { PLAIN_TERMS } from '../../features/lab/plainTerms';
import { clickPeriodMs, clickWindowScale } from './fxClickTempo';
// Screen Guides (owner 2026-10-31): every effect lab is a CONCEPT lab (built-in
// test sources, badged teaching models, no mic, no real-world measurement), so
// each passes its per-tab guide and accuracy: false — the ⓘ takes the chip's spot.
import { equalizerScreenGuide } from './eq/equalizerScreenGuides';
import { delayScreenGuide } from './delayScreenGuides';
import { reverbScreenGuide } from './reverbScreenGuides';
import { chorusScreenGuide } from './chorusScreenGuides';
import { flangerScreenGuide } from './flangerScreenGuides';
import { phaserScreenGuide } from './phaserScreenGuides';
import { compressionScreenGuide } from './compressionScreenGuides';
import { compSineGrDb } from './compSineGr';
import { COMP_CYCLE_MS, COMP_DRY_LEAD_MS, COMP_SOURCE_PEAK_DB, compBurstGrPeakDb, compNoteSchedule } from './compBurstGr';
import { gateScreenGuide } from './gateScreenGuides';
import { GATE_EVENT_PEAK_DB, gateClickGrPeakDb, gateEventGrPeakDb, gateEventSchedule, gateNoiseStats } from './gateEventGr';
import { LIMIT_EVENT_PEAK_DB, limitClickGrPeakDb, limitEventGrPeakDb, limitEventSchedule, limitNoiseGrPeakDb, limitSteadyGrDb } from './limiterEventGr';
import { limiterScreenGuide } from './limiterScreenGuides';
import { distortionScreenGuide } from './distortionScreenGuides';
import { phaseScreenGuide } from './phaseScreenGuides';
import { stereoScreenGuide } from './stereoScreenGuides';

const P = FX_PARAM;
const ANALYTIC = 'DESIGNED RESPONSE — CALCULATED, NOT A MEASUREMENT';

/** Every lab generator is normalised to peak at −20 dBFS — the figure the
 *  dynamics captions have asserted since they were ratified. Naming it once
 *  lets the transfer curves MARK it instead of only describing it. */
const SOURCE_PEAK_DB = -20;

// Shared sources (`short` = the compact dock-key value).
const SRC_PINK = { label: 'PINK NOISE', short: 'PINK', gen: { mode: GEN_MODES.pink }, blurb: 'Steady broadband noise, equal energy per octave — the best source for HEARING a change in the balance of frequencies.' };
const SRC_WHITE = { label: 'WHITE NOISE', short: 'WHITE', gen: { mode: GEN_MODES.white }, blurb: 'Equal energy per Hz — brighter than pink. The top octaves dominate, so high-end changes leap out.' };
const srcSine = (hz: number) => ({ label: `SINE ${hz} Hz`, short: `${hz} Hz`, gen: { mode: GEN_MODES.sine, frequency: hz }, steadyPeakDb: SOURCE_PEAK_DB });
// Stereo Imaging lab, engine 10 (stereo spread): two-channel versions of the
// lab sources whose L/R correlation matches the scope's model input (cos 1.1 =
// +0.45), plus the mono comparison. Labels + blurbs: NEW COPY — owner review.
// Blurbs are two lines on a phone (2026-12-05): a third line pushed the open
// SOURCE settings up until a guide card had no room left beside the graph.
const SRC_PINK_STEREO = {
  label: 'PINK NOISE · STEREO', short: 'ST PINK',
  gen: { mode: GEN_MODES.pink, stereoSpreadRad: STEREO_TEST_LR_RAD },
  blurb: 'A noise that differs between left and right. It has a SIDE, so WIDTH can widen it.',
};
const SRC_SINE_STEREO = {
  label: 'SINE 440 Hz · STEREO', short: 'ST 440',
  gen: { mode: GEN_MODES.sine, frequency: 440, stereoSpreadRad: STEREO_TEST_LR_RAD },
  blurb: 'One steady frequency. Right runs a little later than left, so it has a SIDE too.',
};
const SRC_PINK_MONO = {
  label: 'PINK NOISE · MONO', short: 'MONO',
  gen: { mode: GEN_MODES.pink },
  monoCompare: true,
  blurb: 'The same noise in left and right. It has no SIDE, so WIDTH has nothing to widen.',
};
// `bpm` is the lab's OPENING tempo: the student moves it on the SOURCE fader
// (owner 2026-11-25, click tempo, D85; FxLabScreen + fxClickTempo), and the
// tray label, key value and generator tempo follow (liveClickSource). The
// screen adds the tempo sentence to this blurb with the lab's own range.
/** RATIO and MAKEUP sliders (owner 2026-12-02: "add the sliders"; the EQ
 *  lesson of 2026-12-01: every control the lesson teaches by moving it gets
 *  its own slider). RATIO moves in half steps up to 10:1, whole steps above,
 *  so 2:1, 4:1, 8:1 and 20:1 can be set exactly; its readout shows its word
 *  beside its number (D75). */
export function compRatioSnap(v: number): number {
  return v < 10 ? Math.round(v * 2) / 2 : Math.round(v);
}
export function compRatioWord(r: number): string {
  return r < 1.5 ? 'NO CHANGE' : r < 3 ? 'GENTLE' : r < 6 ? 'MEDIUM' : r < 12 ? 'STRONG' : 'ALMOST A WALL';
}
const compNum = (v: number) => (Number.isInteger(v) ? `${v}` : v.toFixed(1));
export function compMakeupText(v: number): string {
  return v <= 0 ? '0 dB' : `+${compNum(v)} dB`;
}

/** THE SOUND EVENT: one 1 kHz note with a real ADSR shape (a short loud
 *  start, then a held part 8 dB lower, then a fade), 0.8 s long, one
 *  every 3 s (owner 2026-12-02: "1 every 3 s"; 2026-12-03: "the waveform
 *  traveling by should have a real ADSR shape to it and not a square
 *  on/sustain/off block"; picked "Real ADSR, true GR"). FxLabScreen paces
 *  it and writes its level in 15 ms steps (paceMs, paceOnMs, paceEnv; the
 *  shape is compBurstGr.ts compNoteSchedule, the one the display draws). The
 *  tone STARTS at the shape's first level, so `gen.levelDb` is set here. */
const COMP_NOTE_ENV = compNoteSchedule();
const SRC_BURST_1K = {
  label: 'SOUND EVENT 1 kHz',
  short: 'EVENT',
  gen: { mode: GEN_MODES.sine, frequency: 1000, levelDb: COMP_SOURCE_PEAK_DB + COMP_NOTE_ENV.startDb },
  // Owner 2026-12-05: "the note should start at screen left, then repeat
  // again as it crosses the compressor bar": DRY first (THRESH held at 0 dB,
  // over every note), then through the compressor. The display draws each note
  // whole with a white NOW line at the moment heard (owner 2026-12-05, "NOW bar
  // sweeps the note"). MAKEUP is held at 0 dB for the dry note too (owner 2026-12-05: "Make up gain is
  // affecting incoming signal. should only affect outgoing post compressor signal for user comparisson").
  paceMs: COMP_CYCLE_MS,
  paceOnMs: COMP_NOTE_ENV.offMs,
  paceEnv: COMP_NOTE_ENV,
  paceDry: { set: [{ paramId: P.thresholdDb, value: 0 }, { paramId: P.makeupDb, value: 0 }], againAtMs: COMP_DRY_LEAD_MS },
  walkKey: 'burst',
  blurb: 'One 1 kHz note, heard twice: first as it is, shown on IN, then again through the compressor, shown on OUT. A white NOW line marks the moment you hear. The note has a short loud start, a quieter held part and a fade at the end, like a note on a real instrument. The loud start is short, so it shows what each ATTACK setting catches.',
};
const srcClick = (bpm: number) => ({ label: `CLICK ${bpm}`, short: `${bpm} BPM`, gen: { mode: GEN_MODES.click, clickBpm: bpm }, blurb: 'A dry click with silence between hits, so echoes, tails and pumping are easy to hear.' });

/** What a dynamics hero draws coming IN, from the selected source (fix pass
 *  2026-10-16): the click's real tempo, a sine's steady level, or noise. */
/** `ping`: draw a CLICK as the real 5 ms ping, not the drum-hit model (the
 *  compressor, D41 J4 — see fxAnim DynSignal). */
function dynSignalOf(src?: FxSourceSpec, ping = false): DynSignal {
  const g = src?.gen;
  // The LIVE tempo (the source FxLabScreen hands in carries the student's),
  // and how far the window stretches with it (owner 2026-11-25: the picture
  // keeps step with the sound; 1 at the lab's own tempo).
  if (g?.mode === GEN_MODES.click) {
    return { kind: 'hits', periodMs: clickPeriodMs(g.clickBpm), windowScale: clickWindowScale(src?.clickOpenBpm, g.clickBpm), ...(ping ? { ping: true } : null) };
  }
  // The SOUND EVENT (a paced 300 ms sine) before any steady sine.
  if (ping && src?.walkKey === 'burst') return { kind: 'burst' };
  if (g?.mode === GEN_MODES.sine) return { kind: 'steady' };
  if (ping && g?.mode === GEN_MODES.burst) return { kind: 'burst' };
  return { kind: 'noise' };
}

/** The chorus scope's tone: the sine source's own pitch; with a noise source,
 *  440 Hz stands for one component of it (the hero says so on the glass). */
function chorusToneOf(src?: FxSourceSpec): { srcHz: number; srcIsNoise: boolean } {
  const g = src?.gen;
  if (g?.mode === GEN_MODES.sine && g.frequency) return { srcHz: g.frequency, srcIsNoise: false };
  return { srcHz: 440, srcIsNoise: true };
}

/** The selected source is a noise generator (PINK / WHITE). Distortion and
 *  Phase still DRAW a sine; this only switches their IN note (2026-10-31). */
function isNoiseSrc(src?: FxSourceSpec): boolean {
  const m = src?.gen?.mode;
  return m === GEN_MODES.pink || m === GEN_MODES.white;
}

/** What the delay / reverb / flanger / phaser heroes draw coming IN — the
 *  selected SOURCE as the generator makes it (fix wave 2026-10-16). */
function fxSrcOf(src?: FxSourceSpec): FxSrc {
  const g = src?.gen;
  if (g?.mode === GEN_MODES.click) return { kind: 'click', periodMs: clickPeriodMs(g.clickBpm), windowScale: clickWindowScale(src?.clickOpenBpm, g.clickBpm) };
  if (g?.mode === GEN_MODES.burst) return { kind: 'burst', hz: g.frequency ?? 1000 };
  if (g?.mode === GEN_MODES.sine) return { kind: 'tone', hz: g.frequency ?? 1000 };
  return { kind: 'noise', color: g?.mode === GEN_MODES.white ? 'white' : 'pink' };
}

// Retrieval checks (learning pass 2026-08-31): the FX fleet was the app's
// sole zero-retrieval holdout — knobs and prose, never "prove you saw it".
// Two checks per lab, drawn from each lab's own captions and COMMON MISTAKES.
// All NEW COPY — owner review.

// ─────────────────────────────────────────────────────────── LAB 1 · EQ ──
const EQ_TYPE = P.eqBand(0, 'type');
const EQ_FREQ = P.eqBand(0, 'freq');
const EQ_Q = P.eqBand(0, 'q');
const EQ_GAIN = P.eqBand(0, 'gain');

/** The band the current param values describe — shared by the static hero
 *  and the animated hero so both ALWAYS show the same filter. */
function eqBandOf(v: Record<number, number>): EqBandSpec {
  return {
    type: v[EQ_TYPE] === EQ_BAND_TYPES.peak ? 'peak'
      : v[EQ_TYPE] === EQ_BAND_TYPES.lowShelf ? 'lowShelf'
      : v[EQ_TYPE] === EQ_BAND_TYPES.highShelf ? 'highShelf'
      : v[EQ_TYPE] === EQ_BAND_TYPES.lowPass ? 'lowPass' : 'highPass',
    freq: v[EQ_FREQ], q: v[EQ_Q], gainDb: v[EQ_GAIN],
  };
}

/** The Q slider's word (D75): WIDE under 1.4, NARROW from 4 up, MEDIUM between. */
export function eqQWord(q: number): 'WIDE' | 'MEDIUM' | 'NARROW' {
  return q < 1.4 ? 'WIDE' : q < 4 ? 'MEDIUM' : 'NARROW';
}

/** Bands 1–5 off: the EQ audition modules push up to six live bands and a
 *  reset clears only `enabled`, so without this an audition's bands stay in the
 *  sound while the curve draws band 0 alone. The screen says the curve is
 *  exactly the filter (the SignalChain lab's DEFAULTS do the same). */
export const EQ_OTHER_BANDS_OFF = [1, 2, 3, 4, 5].map((b) => ({ paramId: P.eqBand(b, 'type'), value: EQ_BAND_TYPES.off }));

/** A value as the labs print it: the minus sign "−" every guide uses, never a hyphen (Pixel walk 2026-12-15, E-A and L-C). */
const minusSign = (v: number | string): string => String(v).replace('-', '−');

const eqConfig: FxLabConfig = {
  labId: 'eq',
  guide: equalizerScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The picture shows what you would hear: move FREQ, GAIN and Q and watch the band on the FREQUENCY GRAPH and the wave on OUT.',
  fxId: FX.eq,
  title: 'EQUALIZER LAB',
  subtitle: 'Boost · Cut · Q · Filter shapes',
  intro:
    'Shape the balance of frequencies and SEE what one band does on the FREQUENCY GRAPH. One band, ' +
    'four controls. The graph is worked out from the same math as the filter the audio runs through.',
  exploreCaption: 'Pick a filter shape, set its center frequency, and watch the FREQUENCY GRAPH. Then play pink noise through it.',
  sources: [SRC_PINK, srcSine(440), SRC_WHITE],
  fixed: EQ_OTHER_BANDS_OFF,
  params: [
    {
      // The continuous teaching fader: sweep the bell across the spectrum and
      // watch the curve (and the audio) move with it.
      label: 'FREQUENCY', short: 'FREQ', paramId: EQ_FREQ, lessonKey: 'frequency',
      choices: [100, 250, 500, 1000, 2000, 4000, 8000].map((f) => ({ label: f >= 1000 ? `${f / 1000}k` : `${f}`, value: f })),
      initial: 1000,
      fader: {
        min: 100, max: 8000, log: true, snap: Math.round,
        format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${Math.round(v)} Hz`),
        formatShort: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`),
      },
    },
    {
      label: 'FILTER TYPE', short: 'TYPE', paramId: EQ_TYPE, lessonKey: 'filter_type',
      choices: [
        { label: 'PEAK (BELL)', value: EQ_BAND_TYPES.peak, blurb: 'Boosts or cuts a BAND around the frequency and leaves the rest alone. Use it for precise changes.' },
        { label: 'LOW SHELF', value: EQ_BAND_TYPES.lowShelf, blurb: 'Everything BELOW the frequency rises or falls together: a broad change to the low end.' },
        { label: 'HIGH SHELF', value: EQ_BAND_TYPES.highShelf, blurb: 'Everything ABOVE the frequency rises or falls together. A boost here makes the sound brighter and airier.' },
        { label: 'HIGH-PASS', value: EQ_BAND_TYPES.highPass, blurb: 'CUTS everything below the frequency on a steady 12 dB-per-octave slope, not by one set amount. Use it to remove rumble and mud.' },
        { label: 'LOW-PASS', value: EQ_BAND_TYPES.lowPass, blurb: 'CUTS everything above the frequency on a steady slope, so the sound gets darker. Add a high-pass and you get the "telephone" sound.' },
      ],
      initial: EQ_BAND_TYPES.peak,
    },
    {
      label: 'GAIN', paramId: EQ_GAIN, lessonKey: 'gain',
      choices: [-12, -6, 0, 6, 12].map((g) => ({ label: `${g > 0 ? '+' : ''}${minusSign(g)} dB`, value: g })),
      initial: 6,
      // Its own slider too (owner 2026-12-01): drag the band up and down.
      fader: {
        min: -12, max: 12, snap: (v) => Math.round(v * 2) / 2,
        format: (v) => `${v > 0 ? '+' : ''}${minusSign(Number.isInteger(v) ? v : v.toFixed(1))} dB`,
        // The key and the readout cell print the same half step as the lane
        // (seen 2026-12-01: -5.5 dB read "-5" on the GAIN cell).
        formatShort: (v) => `${v > 0 ? '+' : ''}${minusSign(Number.isInteger(v) ? v : v.toFixed(1))}`,
      },
    },
    {
      label: 'Q (BANDWIDTH)', short: 'Q', paramId: EQ_Q, lessonKey: 'q',
      choices: [
        { label: '0.7 WIDE', value: 0.7 },
        { label: '1.4', value: 1.4 },
        { label: '4', value: 4 },
        { label: '8 NARROW', value: 8 },
      ],
      initial: 1.4,
      // Its own slider too (owner 2026-12-01): drag the band wide or narrow.
      // D75: the readout shows its number beside its word (the old chips' WIDE
      // and NARROW, with MEDIUM between: 1.4 is about an octave wide, 4 about
      // a third of one).
      fader: {
        min: 0.7, max: 8, log: true, snap: (v) => Math.round(v * 10) / 10,
        format: (v) => `Q ${v.toFixed(1)} ${eqQWord(v)}`,
        formatShort: (v) => v.toFixed(1),
      },
    },
  ],
  bezel: [
    // First-visit captions (phase 2, S3): what each code means.
    { k: 'TYPE', paramId: EQ_TYPE, caption: 'shape' },
    { k: 'FREQ', paramId: EQ_FREQ, caption: 'where' },
    { k: 'GAIN', paramId: EQ_GAIN, caption: 'how much' },
    { k: 'Q', paramId: EQ_Q, caption: 'how wide' },
  ],
  // Gray out what the shape ignores (lab fix round 2026-11-14, quick win 16 —
  // EQ Lab module 6 already does it): GAIN on both pass filters, Q on the
  // high-pass (fxViz eqResponseDb: butterworthHighPassDb takes no q or gain;
  // the low-pass is rbjLowPass(freq, q), so its Q stays live).
  ignoredBy: (id, v) => {
    const pass = v[EQ_TYPE] === EQ_BAND_TYPES.highPass || v[EQ_TYPE] === EQ_BAND_TYPES.lowPass;
    if (id === EQ_GAIN && pass) return 'a pass filter has no gain. It cuts everything past the cutoff on a fixed slope';
    if (id === EQ_Q && v[EQ_TYPE] === EQ_BAND_TYPES.highPass) return 'this high-pass has a fixed slope, so Q changes nothing. On LOW-PASS, Q shapes the corner';
    return undefined;
  },
  Hero: (v) => {
    const band = eqBandOf(v);
    // Where the band is (owner 2026-11-25, audit B17): at GAIN 0 dB the curve is
    // flat, so the marker shows FREQ (and a bell's Q, as its half-gain bandwidth (Q)).
    const markHz = eqBandMarkHz([band]);
    return (
      <ResponseCurveGraph
        band={markHz != null ? { f: markHz, q: band.type === 'peak' ? band.q : undefined } : undefined}
        curves={[
          { at: () => 0, emphasis: 'ref' },
          { at: (f) => eqResponseDb([band], f), emphasis: 'main' },
        ]}
      />
    );
  },
  anim: (v, src) => ({ kind: 'eq', bands: [eqBandOf(v)], src: fxSrcOf(src) }),
  heroBadge: ANALYTIC,
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the EQ is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'This curve is worked out from the filter’s math, not measured.',
  // Pass filters ignore GAIN (and HP ignores Q) — the caption used to keep
  // printing both anyway (fix 2026-08-31). NEW COPY — owner review.
  heroCaption: (v) => {
    const f = v[EQ_FREQ] >= 1000 ? `${v[EQ_FREQ] / 1000} kHz` : `${v[EQ_FREQ]} Hz`;
    if (v[EQ_TYPE] === EQ_BAND_TYPES.highPass || v[EQ_TYPE] === EQ_BAND_TYPES.lowPass) {
      return v[EQ_TYPE] === EQ_BAND_TYPES.highPass
        ? `High-pass at ${f}. GAIN and Q don't apply to the high-pass — the slope is fixed; only the cutoff moves.`
        : `Low-pass at ${f}. GAIN doesn't apply to a pass filter, but on the low-pass Q shapes the corner — a high Q adds a bump just before the cutoff.`;
    }
    return (
      `${v[EQ_GAIN] > 0 ? '+' : ''}${minusSign(v[EQ_GAIN])} dB at ${f}, Q ${v[EQ_Q]}. ` +
      (v[EQ_Q] >= 4 ? 'A narrow Q is for precise fixes. For gentle, musical changes, use a wide Q.' : 'A lower Q makes a broader, more musical change.')
    );
  },
  checks: [
    {
      question: 'You need to remove 60 Hz hum without touching the bass around it. Which move?',
      options: [
        'A narrow high-Q cut at 60 Hz',
        'A low shelf cut at 100 Hz',
        'A high-pass filter at 200 Hz',
      ],
      correctIdx: 0,
      reveal:
        'A narrow (high-Q) cut takes out just the hum frequency (its overtones may need notches too) and leaves the neighboring bass alone. The shelf and the high-pass both take real bass with them.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'A shelf lowers everything below 100 Hz together, so the bass around the hum goes down too.',
        2: 'A high-pass at 200 Hz removes everything below it, including the bass you wanted to keep.',
      },
      wrongHint: 'Drag the Q slider to Q 8.0 NARROW and watch how little of the FREQUENCY GRAPH moves.',
    },
    {
      question: 'A HIGH-PASS filter is set at 250 Hz. What does the GAIN control do to it?',
      options: [
        'Sets how deep the cut below 250 Hz is',
        'Nothing: a pass filter has no gain to set',
        'Boosts everything above 250 Hz by that amount',
      ],
      correctIdx: 1,
      reveal:
        'Pass filters CUT everything past the cutoff at a set slope — there is no amount to set. In this lab GAIN belongs to bells and shelves. (On the low-pass, Q shapes the corner; on the high-pass it does nothing.)',
      // GAIN locks on a pass filter now (quick win 16), so it can no longer be
      // tapped through; the locked key's own note is the evidence.
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'A pass filter has no depth to set: past the cutoff it keeps falling on its fixed slope.',
        2: 'Turning up everything above a frequency is a shelf’s job. Pick HIGH SHELF and watch the FREQUENCY GRAPH above 250 Hz while you drag GAIN.',
      },
      wrongHint: 'Switch TYPE to HIGH-PASS, then tap the GAIN key and read what it says.',
    },
  ],
};
export const EqLabScreen = () => <FxLabScreen config={eqConfig} />;

// Rule book F3: 100% wet is the send/return setting. One line, shared by the
// delay and reverb MIX choices, so the insert-vs-send difference is stated.
const SEND_RETURN_WET =
  'The usual setting on an aux send/return: the dry signal stays on the channel and the return adds only the effect. When the effect is used as an insert, MIX does the blending instead.';

/** dB lost at f by one pass through the delay's in-loop one-pole low-pass.
 *  fxAnim's onePoleGain, written out here because fxAnim is the Skia-gated
 *  module: importing it would load Skia for this file too. A test pins the
 *  two to the same numbers. */
function onePoleLossDb(fcHz: number, fHz: number): number {
  const fs = 48000;
  const c = 1 - Math.exp((-2 * Math.PI * fcHz) / fs);
  const wv = (2 * Math.PI * fHz) / fs;
  const a = 1 - c;
  return -20 * Math.log10(c / Math.hypot(1 - a * Math.cos(wv), a * Math.sin(wv)));
}

/** DAMP's picture is honest but small (about 1 dB per repeat at the click's
 *  1 kHz at DARK 2k), so the number is said in words, never exaggerated. The
 *  first repeat is the raw input; damping acts on every pass after it. */
function delayDampPhrase(dampHz: number, feedback: number): string {
  if (dampHz >= 20000) return '';
  if (feedback <= 0) return ' REPEAT DAMPING needs FEEDBACK: the single repeat is not filtered.';
  return ` REPEAT DAMPING: each repeat after the first loses another ${onePoleLossDb(dampHz, 1000).toFixed(1)} dB at 1 kHz, the CLICK’s pitch. Higher frequencies lose more than that, so the damping is easier to hear on PINK.`;
}

/** The Delay lab's OPENING tempo (DL-02): the CLICK source, LEARN's example
 *  and the caption all start at it. One beat = 60,000 ÷ 120 = 500 ms. The
 *  student can move the CLICK's tempo (owner 2026-11-25, click tempo, D85). */
const DELAY_BPM = 120;

/** The caption's tempo line for a TIME of 250 ms or more, at the CLICK's LIVE
 *  tempo (`clickBpm`, the one the student set; the opening 120 BPM when
 *  omitted). The note values the CLICK's tempo gives (an eighth, a dotted
 *  eighth, a quarter) are named at that tempo; any other TIME keeps the
 *  quarter-note law, the formula LEARN teaches. Within 2 ms counts as on the
 *  note (the fader rounds to 1 ms). At the opening tempo the words are exactly
 *  as before; once the tempo moves, an eighth or a dotted eighth also names
 *  its quarter-note tempo, so LEARN's "TIME 500 ms names a quarter-note at
 *  120 BPM" stays true with the CLICK at 60 or 90 BPM. */
function delayTempoPhrase(timeMs: number, clickBpm: number = DELAY_BPM): string {
  const beatMs = 60000 / clickBpm;
  const near = (beats: number) => Math.abs(timeMs - beats * beatMs) <= 2;
  const bpm = Math.round(60000 / timeMs);
  const quarter = clickBpm === DELAY_BPM ? '' : ` That spacing = a quarter note at ${bpm} BPM.`;
  // "the FIRST repeat" (checker 2026-11-15): with FDBK up, repeat 2 lands ON
  // the next click (2 × an eighth = one beat), so only the first sits halfway.
  if (near(0.5)) return `${timeMs} ms = an eighth note at the CLICK’s ${clickBpm} BPM: the first repeat lands halfway between two clicks.${quarter}`;
  if (near(0.75)) return `${timeMs} ms = a dotted eighth at the CLICK’s ${clickBpm} BPM, a classic delay rhythm.${quarter}`;
  return bpm === clickBpm
    ? `That spacing = a quarter note at ${bpm} BPM, the CLICK’s tempo: each repeat lands on the next click.`
    : `That spacing = a quarter note at ${bpm} BPM — match the delay to the song's tempo and the repeats land ON the beat.`;
}

// ──────────────────────────────────────────────────────── LAB 2 · Delay ──
const delayConfig: FxLabConfig = {
  labId: 'delay',
  guide: delayScreenGuide,
  accuracy: false,
  // Silent learner (S3 example, 2026-11-14): G6b walked step 2 silently and
  // "it works": the display draws every repeat.
  soundOffLine: 'Sound off? The display draws each click and every echo you would hear: set TIME and FEEDBACK and watch the repeats.',
  fxId: FX.delay,
  title: 'DELAY LAB',
  subtitle: 'Echoes · Feedback · Ping-pong',
  intro:
    'A delay repeats the signal after a set time. The timeline below IS the echo pattern: ' +
    'spacing = delay time, shrinking height = feedback, sides = ping-pong.',
  // NEW COPY 2026-10-16 (art fix wave) — owner review: says what the display is.
  exploreCaption:
    'Display: each click (gray) passes through DELAY and its repeats follow it out. The gap between them is the delay TIME, and each ' +
    'repeat is smaller, as set by FEEDBACK. The ruler under OUT counts seconds since the click reached DELAY. Use the CLICK source: a ' +
    'steady tone or noise hides its repeats.',
  // ONE TEMPO (owner 2026-11-15: "build waves 1 thru 3", D62 adoption plan,
  // item DL-02): the click, the TIME default, the caption and LEARN all work
  // at 120 BPM. TIME opens at 250 ms, an eighth note at 120 BPM, so each
  // echo lands halfway between two clicks and is seen on its own; at 500 ms
  // it would hide under the next click, and FEEDBACK's trail with it.
  sources: [srcClick(DELAY_BPM), SRC_PINK, srcSine(220)],
  params: [
    {
      label: 'DELAY TIME', short: 'TIME', paramId: P.timeMs, lessonKey: 'delay_time',
      choices: [
        { label: '80 ms SLAP', value: 80 },
        { label: '150 ms', value: 150 },
        { label: '250 ms', value: 250 },
        { label: '500 ms', value: 500 },
      ],
      initial: 250,
      // The teaching fader: ride the time and hear/see the spacing stretch.
      fader: { min: 80, max: 500, log: true, snap: Math.round, format: (v) => `${Math.round(v)} ms` },
    },
    {
      label: 'FEEDBACK', short: 'FDBK', paramId: P.delayFeedback, lessonKey: 'feedback',
      choices: [0, 0.25, 0.5, 0.75].map((f) => ({ label: `${f * 100}%`, value: f })),
      // Opens at 0% (DL-01): each click comes back ONCE, so the first picture
      // is one gray click and one blue echo, not overlapping trails.
      initial: 0,
    },
    {
      label: 'MIX', paramId: P.delayMix, lessonKey: 'wet_dry',
      choices: [
        { label: '25%', value: 0.25 },
        { label: '50%', value: 0.5 },
        { label: '100% WET', value: 1.0, blurb: SEND_RETURN_WET },
      ],
      initial: 0.5,
    },
    {
      label: 'PING-PONG', paramId: P.pingpong, lessonKey: 'ping_pong',
      choices: [
        { label: 'OFF', value: 0 },
        { label: 'ON (L↔︎R)', value: 1 },
      ],
      initial: 0,
    },
    {
      label: 'REPEAT DAMPING', paramId: P.dampHz, lessonKey: 'filtering',
      choices: [
        { label: 'DARK 2k', value: 2000 },
        { label: 'TAPE 6k', value: 6000 },
        { label: 'OFF 20k', value: 20000 },
      ],
      initial: 6000,
    },
  ],
  bezel: [
    { k: 'TIME', paramId: P.timeMs, caption: 'gap to echo' },
    { k: 'FDBK', paramId: P.delayFeedback, caption: 'trail length' },
    { k: 'MIX', paramId: P.delayMix, caption: 'echo level' },
  ],
  // SH-64 (owner 2026-11-15, "build waves 1 thru 3"): at FDBK 0% the one
  // repeat is the raw input (Effects.hpp: line = in + fb·LP(line)), so REPEAT
  // DAMPING has nothing to filter; its tray section grays with the reason.
  ignoredBy: (paramId, v) =>
    paramId === P.dampHz && v[P.delayFeedback] <= 0 ? 'needs FDBK above 0%: one repeat is not filtered' : undefined,
  // Ping-pong + damping share one tray (the repeats' character) — dock ≤5.
  dockGroups: [
    {
      id: 'color', label: 'COLOR', paramIds: [P.pingpong, P.dampHz], lessonKey: 'filtering',
      valueLabel: (v) =>
        `${v[P.pingpong] > 0.5 ? 'PP·' : ''}${v[P.dampHz] >= 20000 ? 'OFF' : `${v[P.dampHz] / 1000}k`}`,
    },
  ],
  Hero: (v) => (
    <EchoTimelineGraph timeMs={v[P.timeMs]} feedback={v[P.delayFeedback]} mix={v[P.delayMix]} pingpong={v[P.pingpong] > 0.5} />
  ),
  anim: (v, src) => ({
    kind: 'delay',
    timeMs: v[P.timeMs],
    feedback: v[P.delayFeedback],
    mix: v[P.delayMix],
    pingpong: v[P.pingpong] > 0.5,
    dampHz: v[P.dampHz],
    src: fxSrcOf(src),
  }),
  heroBadge: 'ECHO PATTERN — CALCULATED (spacing = time · decay = feedback)',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the echoes is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'Worked out from your settings: the spacing is the delay time, the shrinking is feedback.',
  // `ctx.clickBpm` = the CLICK's live tempo (owner 2026-11-25, click tempo).
  heroCaption: (v, ctx) =>
    // At FDBK 0% there is ONE repeat, so "each repeat is 0% of the last" read
    // as nonsense (lab fix round 2026-11-14, G6b Delay).
    (v[P.delayFeedback] <= 0
      ? `${v[P.timeMs]} ms to the only repeat. At FDBK 0% nothing is fed back, so no second repeat follows. `
      : `${v[P.timeMs]} ms between repeats; each repeat is ${Math.round(v[P.delayFeedback] * 100)}% of the last. `) +
    // A BPM is named only where it is a usual song tempo (≤ 240 BPM → TIME ≥ 250 ms);
    // 80 ms would read "750 BPM", which means nothing — that range is slapback.
    (v[P.delayFeedback] >= 0.75 ? 'High feedback makes a long trail. Near 100%, the repeats hardly fade and can build up (runaway).'
      : v[P.timeMs] <= 150 ? 'Slapback range (about 60–150 ms) — a quick repeat just behind the source, not tied to the tempo.'
      : v[P.timeMs] < 250 ? 'A short echo — too quick to be a quarter note at a usual song tempo.'
      : delayTempoPhrase(v[P.timeMs], ctx?.clickBpm)) +
    delayDampPhrase(v[P.dampHz], v[P.delayFeedback]),
  checks: [
    {
      question: 'You raise FEEDBACK from 25% to 75%. What changes?',
      options: [
        'The echoes arrive closer together in time',
        'Each echo fades less, so the trail lasts longer',
        'The first echo arrives sooner after the click',
      ],
      correctIdx: 1,
      reveal:
        'Feedback sends the output back into the delay. At 75%, each repeat is 75% of the one before, so the trail fades slowly. Spacing never changes — that is TIME, not feedback.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'The gap between echoes belongs to TIME, not FDBK. Change FDBK and watch whether the echoes move.',
        2: 'When the first echo arrives is set by TIME. FDBK changes the echoes after it.',
      },
      wrongHint: 'Watch the echo heights on the timeline, not their positions.',
    },
    {
      question: 'What separates a delay from a reverb?',
      options: [
        'Delay gives repeats you can count; reverb gives one wash',
        'Delay works on drums, reverb works on vocals',
        'Reverb is just a delay with more feedback added',
      ],
      correctIdx: 0,
      reveal:
        'A delay gives separate copies you can count. Reverb is so many reflections, so close together, that they blend into one fading wash. Both are repeats of the sound, but we hear them differently.',
      // A path that works with sound off (phase 2, S3 "can't listen now"):
      // the two pictures first, the listening test second.
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Both work on any sound. The difference is in what follows the click, not which instrument it is.',
        2: 'More FDBK only makes more repeats you can still count; it never blurs them into one smooth tail.',
      },
      wrongHint: 'Compare the pictures: here each click comes back as repeats you can count; in the Reverb lab it fades as one wash. With sound on, play the click in both.',
    },
  ],
};
export const DelayLabScreen = () => <FxLabScreen config={delayConfig} />;

// ─────────────────────────────────────────────────────── LAB 3 · Reverb ──
/** RT60's plain words, from the one shared definition: 'DECAY TIME'. */
const REVERB_RT60_WORDS = PLAIN_TERMS.rt60.short.toUpperCase();
const reverbConfig: FxLabConfig = {
  labId: 'reverb',
  guide: reverbScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The display draws each click and the fading wash you would hear: drag RT60 and watch the tail stretch.',
  fxId: FX.reverb,
  title: 'REVERB LAB',
  // The words lead, the code beside them (owner 2026-11-15: "build waves 1
  // thru 3", D62 item RV-01), in the shared words of plainTerms.ts.
  subtitle: `${REVERB_RT60_WORDS[0]}${REVERB_RT60_WORDS.slice(1).toLowerCase()} (${PLAIN_TERMS.rt60.term}) · Pre-delay · Damping`,
  intro:
    'Reverb is thousands of reflections blurring into a decaying wash. The graph below is the ' +
    'decay: RT60 is HOW LONG the slope takes to reach −60 dB. It is a time, not an amount.',
  // NEW COPY 2026-10-16 (art fix wave) — owner review: says what the display is.
  exploreCaption:
    'Display: level in decibels (dashed lines at 0, −30 and −60 dB), so a decay is a straight slope. Each click (gray) passes through REVERB; after the ' +
    'GAP (the pre-delay plus 31 ms, drawn larger in THE GAP, ENLARGED) the reverb arrives, colored by its level. It falls 60 dB within the RT60 time: HF DAMPING takes away more of the highs each time the sound goes around ' +
    'the reverb, so this 1 kHz click fades fastest with DARK. A longer RT60 is a gentler slope, and the ' +
    // True at every tempo the lab allows (owner 2026-11-25, click tempo): the
    // sweep window is 1.5 beats and re-triggers on EVERY click (fxAnim
    // revSweepMs), and the ruler names the real seconds.
    'tails pile up into a wash. OUT redraws from the left each time a click reaches REVERB; its ruler counts seconds since then.',
  // The burst names its pitch: the generator keeps the LAST frequency any lab
  // set, so a burst with none played whatever tone the previous lab left.
  sources: [srcClick(60), { label: 'SOUND EVENT 1 kHz', short: 'EVENT', gen: { mode: GEN_MODES.burst, frequency: 1000 } }, SRC_PINK],
  params: [
    {
      label: `${REVERB_RT60_WORDS} (${PLAIN_TERMS.rt60.term})`, short: 'RT60', paramId: P.rt60, lessonKey: 'decay',
      choices: [
        { label: '0.4 s BOOTH', value: 0.4 },
        { label: '0.8 s ROOM', value: 0.8 },
        { label: '1.5 s HALL', value: 1.5 },
        { label: '3 s CHURCH', value: 3 },
        { label: '6 s CAVERN', value: 6 },
      ],
      initial: 1.5,
      // The teaching fader: booth → cavern on one log sweep, tail growing live.
      // Two significant figures below 1 s (slider pass 2026-10-14): a 0.1 s
      // snap stepped the low end of the lane in 25 % jumps.
      fader: { min: 0.4, max: 6, log: true, snap: snap2sig, format: (v) => `${fmt2sig(v)} s` },
    },
    {
      label: 'PRE-DELAY', short: 'PRE-DLY', paramId: P.preDelayMs, lessonKey: 'pre_delay',
      choices: [0, 20, 60].map((ms) => ({ label: `${ms} ms`, value: ms })),
      initial: 20,
    },
    {
      label: 'HF DAMPING', short: 'DAMP', paramId: P.reverbDampHz, lessonKey: 'hf_damping',
      // SH-76 (owner 2026-11-15, "build waves 1 thru 3"): a one-line meaning per
      // tray choice, shown for the selected one only.
      choices: [
        { label: 'DARK 2k', value: 2000, blurb: 'The tail’s highs fade fastest, like a room full of curtains and seats.' },
        { label: 'NATURAL 5.5k', value: 5500, blurb: 'The tail’s highs fade at a middle rate.' },
        { label: 'BRIGHT 12k', value: 12000, blurb: 'The tail keeps its highs longest, like a hard, bare room.' },
      ],
      initial: 5500,
    },
    {
      label: 'MIX', paramId: P.reverbMix, lessonKey: 'mix',
      choices: [
        { label: '35%', value: 0.35 },
        { label: '70%', value: 0.7 },
        { label: '100% WET', value: 1.0, blurb: SEND_RETURN_WET },
      ],
      initial: 0.35,
    },
  ],
  bezel: [
    // RV-01: the readout leads with DECAY TIME, RT60 beside it (DECAY TIME
    // alone in a narrow cell). No caption: the key now says it in words.
    { k: `${REVERB_RT60_WORDS} (${PLAIN_TERMS.rt60.term})`, kNarrow: REVERB_RT60_WORDS, paramId: P.rt60 },
    // SH-36: the same name as its dock key (it read PRE here, PRE-DLY there).
    { k: 'PRE-DLY', paramId: P.preDelayMs, caption: 'wait to start' },
    { k: 'MIX', paramId: P.reverbMix, caption: 'reverb level' },
  ],
  // A FIXED 7.5 s window (D41 fix 2026-11-01), like the Delay graph's: a
  // window of 1.25 × RT60 held the slope and its marker still for every RT60
  // from 0.48 s to 6 s, so the RT60 fader moved nothing visible here.
  Hero: (v) => <DecayCurveGraph rt60={v[P.rt60]} preDelayMs={v[P.preDelayMs]} spanS={DECAY_SPAN_S} />,
  anim: (v, src) => ({
    kind: 'reverb',
    rt60: v[P.rt60],
    preDelayMs: v[P.preDelayMs],
    mix: v[P.reverbMix],
    dampHz: v[P.reverbDampHz],
    src: fxSrcOf(src),
  }),
  heroBadge: 'DECAY SLOPE — CALCULATED (RT60 = time to fall 60 dB)',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the room’s decay is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'Worked out from your settings: RT60 is the time the tail takes to fall 60 dB.',
  heroCaption: (v) =>
    v[P.preDelayMs] === 0
      ? `No pre-delay: the wash starts right after the dry hit, so the two blend together. Then the tail falls 60 dB in ${v[P.rt60]} s.`
      : `${v[P.preDelayMs]} ms pre-delay separates the dry hit from the wash, then the tail falls 60 dB in ${v[P.rt60]} s.`,
  checks: [
    {
      question: 'RT60 = 2.0 s means…',
      options: [
        'The reverb is twice as loud as the dry signal',
        'The tail takes 2 seconds to fall 60 dB',
        '2 seconds pass before the reverb starts',
      ],
      correctIdx: 1,
      reveal:
        'RT60 is a TIME: how long the wash takes to decay 60 dB. It says nothing about how loud the reverb is (that is mix) or when it starts (that is pre-delay).',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'How loud the reverb is belongs to MIX, not RT60.',
        2: 'The wait before the reverb starts belongs to PRE-DELAY, not RT60.',
      },
      wrongHint: 'Look at the decay graph — RT60 is WHERE the slope crosses −60 dB.',
    },
    {
      question: 'A vocal drowns in its own reverb. Which control keeps the wash but pulls the voice forward?',
      options: [
        'A longer RT60, so the wash lasts longer',
        'PRE-DELAY: a gap before the wash starts',
        'More high-frequency damping on the tail',
      ],
      correctIdx: 1,
      reveal:
        'Pre-delay separates the dry sound from its reverb in time, so the consonants come through before the wash arrives. The amount of reverb stays the same, but the words are clearer.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'A longer RT60 makes the wash last longer, so the voice drowns even more.',
        2: 'Damping darkens the tail, but the tail still starts right on top of each word.',
      },
      wrongHint: 'Raise PRE-DELAY and watch the gap open between the hit and the tail.',
    },
  ],
};
export const ReverbLabScreen = () => <FxLabScreen config={reverbConfig} />;

// ─────────────────────────────────────────── Mod trio hero (comb sweep) ──
// A comb repeats every 1/delay in LINEAR frequency, so on this log axis its
// notches crowd closer than a pixel above a few hundred Hz. `periodHz` makes
// the graph draw each column's true min..max (grading fix 2026-10-16: the
// 384-point sampling aliased a 20 ms comb into a random-height amber moiré).
// `markHz` marks a source tone on the axis (the chorus lab's 440 Hz sine).
function combSweepHero(centerMs: number, sweepMs: number, mix: number, fb: number, markHz?: number) {
  const lo = Math.max(centerMs - sweepMs, 0.05);
  const hi = centerMs + sweepMs;
  return (
    <ResponseCurveGraph
      dbRange={16}
      band={markHz ? { f: markHz, color: '#9a9ca8' } : undefined}
      curves={[
        { at: (f) => combResponseDb(lo, mix, fb, f), emphasis: 'ghost', periodHz: 1000 / lo },
        { at: (f) => combResponseDb(hi, mix, fb, f), emphasis: 'ghost', periodHz: 1000 / hi },
        { at: (f) => combResponseDb(centerMs, mix, fb, f), emphasis: 'main', periodHz: 1000 / centerMs },
      ]}
    />
  );
}

// ─────────────────────────────────────────────────────── LAB 4 · Chorus ──
const chorusConfig: FxLabConfig = {
  labId: 'chorus',
  guide: chorusScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The bold line on OUT is what you would hear: watch it swell and thin, then set MIX to 100% and watch it keep one height.',
  fxId: FX.mod,
  title: 'CHORUS LAB',
  subtitle: 'Detuned voices · Thickening',
  // CH-03 (owner 2026-11-15, "build waves 1 thru 3"): the notes no longer lean
  // on the flanger, which comes in the next lab.
  intro:
    'Chorus mixes a sound with a copy of itself that is slightly late and wobbles in pitch, like two ' +
    'players who can never be perfectly together. The delay makes many narrow dips, called comb notches, so ' +
    'close they blur into shimmer.',
  // NEW COPY 2026-10-16 (grading fix) — owner review. The old line described
  // the comb graph, not the display above it, and named a CENTER control this
  // lab does not have (its delay key is DELAY).
  exploreCaption:
    'Display: gray = the original sound, blue = the COPY, the bold glowing line = the MIX, what you hear (the two added; ' +
    'its color shows how loud it is). The copy’s delay keeps swinging, so the copy slides and the mix swells ' +
    'and thins — that movement is the chorus. The COPY DELAY graph shows the delay over the last 4 seconds. ' +
    'Compare DELAY on PINK NOISE: on SINE 440 Hz, each setting sounds almost the same.',
  sources: [srcSine(440), SRC_PINK],
  // EVERY PARAM OF A SHARED NODE MUST BE DECLARED HERE. `EffectChain::reset()`
  // only sets param 0 (enabled) to 0 — every other atomic keeps its last
  // written value for the life of the process (Effects.hpp:760). Chorus,
  // flanger and phaser are all FX.mod; phase and stereo are both FX.stereo. So
  // a lab that writes only a SUBSET of its node's params inherits the rest
  // from whichever lab touched them last. Worst case found 2026-09-12: leave
  // the flanger with MIX at 100%, open the PHASER, and mix_=1.0 makes the
  // output the pure all-pass — unity at every frequency, so no notches and no
  // audible phasing at all, while the hero above it draws textbook notches.
  fixed: [
    { paramId: P.modMode, value: 0 },
    { paramId: P.modFeedback, value: 0 },
  ],
  params: [
    {
      label: 'RATE', paramId: P.rateHz, lessonKey: 'rate',
      choices: [
        { label: '0.1 Hz', value: 0.1 },
        { label: '0.5 Hz', value: 0.5 },
        { label: '1 Hz', value: 1 },
        { label: '3 Hz SEASICK', value: 3 },
      ],
      // 0.5 Hz (CH-02, owner 2026-11-15, "build waves 1 thru 3"): at 0.25 Hz one
      // wobble took 4 s, so a quick look saw a still wave; at 0.5 Hz it moves
      // within 2 s and is still a gentle chorus (16 cents of pitch bend on CLASSIC).
      initial: 0.5,
      // The teaching fader: lazy shimmer → seasick on one log sweep.
      // 0.48 … 0.52 Hz rest on 0.50 Hz (2026-12-04): the guide's steps quote
      // the PITCH BEND PEAK at 0.50 Hz (7, 16 and 33 cents), and the − / +
      // keys stepped from 0.51 straight to 0.48, so 0.50 could not be set
      // again by hand once the slider had moved (walked at 375 x 812).
      fader: {
        min: 0.1, max: 3, log: true,
        snap: (v) => {
          const r = Math.round(v * 100) / 100;
          return Math.abs(r - 0.5) < 0.025 ? 0.5 : r;
        },
        format: (v) => `${v.toFixed(2)} Hz`, formatShort: (v) => `${v.toFixed(2)}Hz`,
      },
    },
    {
      label: 'DEPTH', paramId: P.depth, lessonKey: 'depth',
      // SH-76: one line per choice (the copy's delay swings ±6 ms × DEPTH).
      choices: [
        { label: 'SUBTLE', value: 0.2, blurb: 'The copy’s timing wobbles a little: a gentle shimmer.' },
        { label: 'CLASSIC', value: 0.5, blurb: 'A middle wobble: the usual chorus.' },
        { label: 'DEEP', value: 1.0, blurb: 'A wide wobble: the pitch drift is easy to hear.' },
      ],
      initial: 0.5,
    },
    {
      label: 'VOICE DELAY', short: 'DELAY', paramId: P.centerMs, lessonKey: 'delay',
      // CH-02 + SH-76: the tray says why DELAY seems dead on the default SINE.
      choices: [15, 20, 35].map((ms) => ({
        label: `${ms} ms`, value: ms,
        blurb: 'How late the copy runs. On SINE 440 Hz this barely changes the sound: switch SOURCE to PINK NOISE to hear it.',
      })),
      initial: 20,
    },
    {
      label: 'MIX', paramId: P.modMix, lessonKey: 'mix',
      choices: [
        { label: '30%', value: 0.3 },
        { label: '50%', value: 0.5 },
        { label: '100% = VIBRATO', value: 1.0 },
      ],
      initial: 0.5,
    },
  ],
  bezel: [
    { k: 'RATE', paramId: P.rateHz, caption: 'wobble speed' },
    { k: 'DEPTH', paramId: P.depth, caption: 'wobble size' },
    { k: 'MIX', paramId: P.modMix, caption: 'copy level' },
  ],
  Hero: (v, src) => {
    const tone = chorusToneOf(src);
    return combSweepHero(v[P.centerMs], 6 * v[P.depth], v[P.modMix], 0, tone.srcIsNoise ? undefined : tone.srcHz);
  },
  anim: (v, src) => ({
    kind: 'mod',
    flavor: 'chorus',
    rateHz: v[P.rateHz],
    depth: v[P.depth],
    centerMs: v[P.centerMs],
    mix: v[P.modMix],
    feedback: 0,
    ...chorusToneOf(src),
  }),
  heroBadge: ANALYTIC,
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the chorus is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'This curve is worked out from the chorus’s math, not measured.',
  heroCaption: (v) =>
    v[P.modMix] >= 1
      ? 'At 100% wet the dry voice is gone, so the copy has nothing to mix with. That is vibrato, not chorus.'
      : `A copy about ${v[P.centerMs]} ms late makes notches every ${Math.round(1000 / v[P.centerMs])} Hz. They are too close together to hear as a comb, so you hear BEATING instead: the sound swells and fades. ` +
        'The amber curve is the comb now. The dashed curves show how far the LFO (the slow wobble) sweeps it. Higher up, the notches are closer than the screen can draw, so they fill a band. ' +
        'With the SINE source the gray line marks its 440 Hz, which swells and dips as the notches pass it.',
  checks: [
    {
      question: 'At MIX 100% (100% wet) the chorus stops sounding like a chorus. Why?',
      options: [
        'The effect is bypassed at full wet',
        'Only the wobbling copy is left: vibrato',
        'Full wet doubles the level until it distorts',
      ],
      correctIdx: 1,
      reveal:
        'Chorus IS the interference between the steady dry voice and the detuned copy. Without the dry voice, all you hear is one wobbling pitch: vibrato.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'At full wet the effect is still running; only the dry voice is gone. Set MIX to 100% and read the caption under DESIGNED RESPONSE in LAB NOTES.',
        2: 'The level stays about the same at full wet. Ask what is left for the copy to mix with.',
      },
      wrongHint: 'Set MIX to 100% and read the caption under DESIGNED RESPONSE in LAB NOTES.',
    },
    {
      question: 'What actually creates the chorus effect?',
      options: [
        'A copy whose short delay slowly drifts',
        'Two copies panned hard left and right',
        'A bank of narrow, fixed EQ boosts',
      ],
      correctIdx: 0,
      reveal:
        'The copy runs a few tens of milliseconds behind and its timing drifts, like two players who are never perfectly together. That drift is what makes the shimmer.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Panning only places sounds left and right; nothing in it moves over time.',
        2: 'Fixed EQ boosts change the balance of frequencies but never move, and a chorus keeps moving.',
      },
      wrongHint: 'Watch the blue copy slide against the gray original sound on the display.',
    },
  ],
};
export const ChorusLabScreen = () => <FxLabScreen config={chorusConfig} />;

// ────────────────────────────────────────────────────── LAB 5 · Flanger ──
const flangerConfig: FxLabConfig = {
  labId: 'flanger',
  guide: flangerScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? OUT shows the dips you would hear: drag the CENTER slider and watch them spread apart or move closer together.',
  fxId: FX.mod,
  title: 'FLANGER LAB',
  subtitle: 'Sweeping comb · The jet',
  intro:
    // "Evenly spaced IN HZ" (lab fix round 2026-11-14, report §7 Flanger). Since
    // 2026-12-04 the display's own frequency scale is straight (FlangerFlow), so
    // even gaps look even there; LAB NOTES' curve still runs in octaves.
    'A flanger mixes the dry signal with a copy that arrives after a SHORT delay. This makes notches (dips) evenly spaced in Hz: ' +
    'spacing = 1/delay. The LFO (a slow wobble) moves the delay, so all the notches sweep together and make a whoosh, like a passing jet.',
  // NEW COPY 2026-10-16 (art fix wave) — owner review: says what the display is.
  exploreCaption:
    'Display: two frequency graphs. IN is the noise going in; OUT is the noise coming out. The dotted line on OUT is IN LEVEL, ' +
    'for comparison. Each dip is a frequency the late copy cancels. The dips are evenly spaced, and they squeeze together and ' +
    'stretch apart as the copy’s delay swings: that movement makes the jet sound, a whoosh like a passing jet plane. The COPY DELAY graph shows the delay over the last 10 seconds.',
  sources: [SRC_PINK, SRC_WHITE],
  fixed: [{ paramId: P.modMode, value: 1 }],
  params: [
    {
      // The teaching fader FIRST: dragging the center delay by hand IS the
      // original tape flange — every notch slides together as you ride it.
      label: 'CENTER DELAY', short: 'CENTER', paramId: P.centerMs, lessonKey: 'manual',
      choices: [
        { label: '0.5 ms', value: 0.5 },
        { label: '2 ms', value: 2 },
        { label: '5 ms', value: 5 },
      ],
      initial: 2,
      // 1.9 … 2.1 ms rest on 2.0 ms (2026-12-04): the guide's third step sends
      // the slider back to 2.0 and quotes the delay's range there (0.47 to
      // 3.53 ms, 1.49 to 2.51 ms), so 2.0 has to be easy to land on by hand.
      fader: {
        min: 0.5, max: 5, log: true,
        snap: (v) => {
          const r = snap2sig(v);
          return Math.abs(r - 2) < 0.15 ? 2 : r;
        },
        format: (v) => `${fmt2sig(v)} ms`,
      },
    },
    {
      label: 'RATE', paramId: P.rateHz, lessonKey: 'rate',
      choices: [
        { label: '0.1 Hz', value: 0.1 },
        { label: '0.2 Hz JET', value: 0.2 },
        { label: '1 Hz', value: 1 },
        { label: '5 Hz WARBLE', value: 5 },
      ],
      initial: 0.2,
    },
    {
      label: 'DEPTH', paramId: P.depth, lessonKey: 'depth',
      choices: [
        { label: '30%', value: 0.3 },
        { label: '50%', value: 0.5 },
        { label: '90%', value: 0.9 },
      ],
      initial: 0.5,
    },
    {
      label: 'FEEDBACK', short: 'FDBK', paramId: P.modFeedback, lessonKey: 'feedback',
      choices: [
        { label: '0%', value: 0 },
        { label: '40%', value: 0.4 },
        { label: '70% METALLIC', value: 0.7 },
        { label: '−70% HOLLOW', value: -0.7 },
      ],
      initial: 0.4,
    },
    {
      label: 'MIX', paramId: P.modMix, lessonKey: 'mix',
      // SH-76: one line per choice.
      choices: [
        { label: '50% EVEN', value: 0.5, blurb: 'Your dry sound and the delayed copy at equal level, so the notches cut deep.' },
        { label: '100%', value: 1.0, blurb: 'Only the delayed copy: no dry sound is left for it to cancel against.' },
      ],
      initial: 0.5,
    },
  ],
  bezel: [
    { k: 'CENTER', paramId: P.centerMs, caption: 'notch spacing' },
    // One name (owner 2026-11-15: "build waves 1 thru 3", D62 item FL-03): the
    // cell is named for the SWEEP key whose RATE it shows (RATE and DEPTH sit
    // in that tray), never RATE here and SWEEP on the dock.
    { k: 'SWEEP', paramId: P.rateHz, caption: 'sweep speed' },
    { k: 'FDBK', paramId: P.modFeedback, caption: 'ring amount' },
  ],
  // The LFO pair shares one tray (rate × depth = the sweep) — dock ≤5.
  dockGroups: [
    {
      id: 'sweep', label: 'SWEEP', paramIds: [P.rateHz, P.depth], lessonKey: 'rate',
      valueLabel: (v) => `${v[P.rateHz]}·${Math.round(v[P.depth] * 100)}%`,
    },
  ],
  Hero: (v) => combSweepHero(v[P.centerMs], v[P.centerMs] * 0.85 * v[P.depth], v[P.modMix], v[P.modFeedback]),
  anim: (v, src) => ({
    kind: 'mod',
    flavor: 'flanger',
    rateHz: v[P.rateHz],
    depth: v[P.depth],
    centerMs: v[P.centerMs],
    mix: v[P.modMix],
    feedback: v[P.modFeedback],
    spectrum: src?.gen.mode === GEN_MODES.white ? 'white' : 'pink',
  }),
  heroBadge: ANALYTIC,
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the flanger’s notches is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'This curve is worked out from the flanger’s math, not measured.',
  heroCaption: (v) =>
    v[P.modMix] >= 1
      ? 'At 100% MIX there is no dry signal left to cancel against, so there are no deep notches — just a moving delay that wobbles the pitch. At ±70%, FDBK raises peaks that ring. At −70% the sound is hollow, as if it came through a tube. Set MIX to 50% to bring back the dry signal the notches need.'
      : `Notches every ${Math.round(1 / (v[P.centerMs] / 1000))} Hz (spacing = 1/delay), sweeping between the dashed curves. ` +
        (v[P.modFeedback] >= 0.7
          ? 'High feedback lifts tall, narrow peaks between the notches — the comb starts to ring.'
          : v[P.modFeedback] <= -0.7
            ? 'Negative feedback at 50% MIX almost cancels the comb out — set MIX to 100% to hear the hollow tone.'
            : 'The notches are evenly spaced in Hz, but on this octave scale the gaps look smaller toward the right. Compare with the phaser.'),
  checks: [
    {
      question: 'What makes a flanger\u2019s notches different from a phaser\u2019s?',
      options: [
        'A flanger\u2019s notches are evenly spaced in Hz',
        'A flanger always has fewer notches',
        'They are the same effect at different rates',
      ],
      correctIdx: 0,
      reveal:
        'A flanger\u2019s tiny delay cancels the sound at every odd multiple of one frequency, so its notches are evenly spaced, like the teeth of a comb. A phaser\u2019s all-pass stages make only a few notches, unevenly spaced, where the shifted copy cancels the dry sound. That is why the two effects sound different.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'A flanger usually shows many notches, not fewer. Count them on OUT here, then in the Phaser lab.',
        2: 'They are built differently: one from a short delay, one from all-pass stages. Compare how the notches are laid out.',
      },
      wrongHint: 'Compare this comb with the Phaser lab\u2019s curve — count the notches and compare their spacing.',
    },
    {
      question: 'You push flanger FEEDBACK toward the maximum. What happens?',
      options: [
        'The sweep gets faster and faster',
        'Tall, narrow peaks ring between the notches',
        'The whole effect gets quieter and duller',
      ],
      correctIdx: 1,
      reveal:
        'Feedback re-circulates the delayed copy: the peaks between the notches grow taller and narrower, so the comb sounds sharper and more resonant. That is the metallic ring you hear at 70% METALLIC. The sweep speed does not change; that is the LFO\u2019s job.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'RATE in the SWEEP tray sets the sweep speed; FDBK leaves it alone.',
        2: 'FDBK feeds the copy back in, which adds energy rather than taking it away. Compare OUT with the dotted IN LEVEL line.',
      },
      wrongHint: 'Step FDBK from 0% to 70% METALLIC and watch the peaks between the notches on OUT rise above the dotted IN LEVEL line.',
    },
  ],
};
export const FlangerLabScreen = () => <FxLabScreen config={flangerConfig} />;

// ─────────────────────────────────────────────────────── LAB 6 · Phaser ──
/** The phaser's response with RES, as the engine runs it (Effects.hpp
 *  ModEffect, mode 2): mix 0.5 of dry + N first-order (bilinear) all-passes,
 *  A = e^(jφ), φ = −2N·atan(tan(πf/fs) / tan(πfc/fs)), the cascade's previous
 *  output fed back ×RES: y = A·x / (1 − RES·A·e^(−jω)) — the animated
 *  analyser on the glass draws the same law. */
function phaserResDb(fc: number, stages: number, fb: number, f: number): number {
  const fs = 48000;
  const phi = -2 * stages * Math.atan(Math.tan((Math.PI * Math.min(f, 23000)) / fs) / Math.tan((Math.PI * fc) / fs));
  const wv = (2 * Math.PI * f) / fs;
  const ar = Math.cos(phi), ai = Math.sin(phi);
  const dr = 1 - fb * Math.cos(phi - wv), di = -fb * Math.sin(phi - wv);
  const den = Math.max(dr * dr + di * di, 1e-12);
  const yr = (ar * dr + ai * di) / den, yi = (ai * dr - ar * di) / den;
  const hr = 0.5 + 0.5 * yr, hi = 0.5 * yi;
  return 10 * Math.log10(Math.max(hr * hr + hi * hi, 1e-12));
}
const phaserConfig: FxLabConfig = {
  labId: 'phaser',
  guide: phaserScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  // PS-03 (owner 2026-11-15, "build waves 1 thru 3"): every counting step
  // holds the dips still first, or a moving dip gets counted twice or missed.
  soundOffLine: 'Sound off? OUT shows the dips you would hear: set DEPTH (SWEEP) to STATIC, then step STAGES and count them.',
  fxId: FX.mod,
  title: 'PHASER LAB',
  subtitle: 'All-pass stages · Uneven notches',
  // PS-02 (owner 2026-11-15, "build waves 1 thru 3"): what a phaser is on its
  // own first; the flanger comparison second, for a learner who met it.
  intro:
    'A phaser makes a few UNEVEN dips in the sound and sweeps them up and down. It shifts PHASE, not time: all-pass stages ' +
    '(filters that shift phase without changing level) cancel the dry sound at those dips. A flanger is different: its short delay makes an even comb of dips.',
  // NEW COPY 2026-10-16 (art fix wave) — owner review: says what the display is.
  exploreCaption:
    'Display: two frequency graphs. IN is the noise going in; OUT is the noise coming out. The dotted line on OUT is IN LEVEL, ' +
    'for comparison. Each dip is a frequency the phaser’s shifted copy cancels. There are only a few dips, one for every two stages, ' +
    'and they all move together: that movement is the sound of a phaser. The SWEEP graph shows the frequency the dips are grouped around, over the last 10 seconds.',
  sources: [SRC_PINK, SRC_WHITE],
  // EVERY PARAM OF A SHARED NODE MUST BE DECLARED HERE. `EffectChain::reset()`
  // only sets param 0 (enabled) to 0 — every other atomic keeps its last
  // written value for the life of the process (Effects.hpp:760). Chorus,
  // flanger and phaser are all FX.mod; phase and stereo are both FX.stereo. So
  // a lab that writes only a SUBSET of its node's params inherits the rest
  // from whichever lab touched them last. Worst case found 2026-09-12: leave
  // the flanger with MIX at 100%, open the PHASER, and mix_=1.0 makes the
  // output the pure all-pass — unity at every frequency, so no notches and no
  // audible phasing at all, while the hero above it draws textbook notches.
  fixed: [
    { paramId: P.modMode, value: 2 },
    // 0.5 is the value this lab's Hero and anim already assume — declaring it
    // makes the assumption true instead of hoping the last lab agreed.
    { paramId: P.modMix, value: 0.5 },
  ],
  params: [
    {
      // The teaching fader FIRST: drag the notch cluster up and down the
      // spectrum by hand (set DEPTH to STATIC for the pure manual sweep).
      label: 'CENTER', paramId: P.centerHz, lessonKey: 'center',
      choices: [
        { label: '400 Hz', value: 400 },
        { label: '1 kHz', value: 1000 },
        { label: '2 kHz', value: 2000 },
      ],
      initial: 1000,
      // The slider rests on 1000 Hz from 950 to 1050 (2026-12-04): the guide
      // quotes the SWEEP ranges at exactly 1000 Hz (500 to 2000, 250 to 4000).
      fader: { min: 400, max: 2000, log: true, snap: (v) => (v >= 950 && v <= 1050 ? 1000 : Math.round(v)), format: (v) => `${Math.round(v)} Hz` },
    },
    {
      label: 'STAGES', paramId: P.stages, lessonKey: 'stages',
      choices: [2, 4, 6, 8].map((s) => ({ label: `${s}`, value: s })),
      initial: 4,
    },
    {
      label: 'RATE', paramId: P.rateHz, lessonKey: 'rate',
      choices: [
        { label: '0.1 Hz', value: 0.1 },
        { label: '0.3 Hz', value: 0.3 },
        { label: '1 Hz', value: 1 },
        { label: '3 Hz', value: 3 },
      ],
      initial: 0.3,
    },
    {
      label: 'DEPTH (SWEEP)', paramId: P.depth, lessonKey: 'depth',
      choices: [
        { label: 'STATIC', value: 0 },
        { label: '50%', value: 0.5 },
        { label: '100%', value: 1.0 },
      ],
      initial: 0.5,
    },
    {
      label: 'RESONANCE', short: 'RES', paramId: P.modFeedback, lessonKey: 'feedback',
      choices: [
        { label: '0%', value: 0 },
        { label: '30%', value: 0.3 },
        { label: '60%', value: 0.6 },
      ],
      initial: 0.3,
    },
  ],
  bezel: [
    { k: 'STAGES', paramId: P.stages, caption: 'two per dip' },
    { k: 'CENTER', paramId: P.centerHz, caption: 'where dips sit' },
    { k: 'RES', paramId: P.modFeedback, caption: 'ring amount' },
  ],
  // SH-64 (owner 2026-11-15, "build waves 1 thru 3"): at DEPTH (SWEEP) STATIC
  // the LFO moves nothing, so RATE grays in the SWEEP tray with the reason.
  ignoredBy: (paramId, v) => (paramId === P.rateHz && v[P.depth] <= 0 ? 'nothing moves at STATIC' : undefined),
  // The LFO pair shares one tray (rate × depth = the sweep) — dock ≤5.
  dockGroups: [
    {
      id: 'sweep', label: 'SWEEP', paramIds: [P.rateHz, P.depth], lessonKey: 'rate',
      valueLabel: (v) => `${v[P.rateHz]}·${Math.round(v[P.depth] * 100)}%`,
    },
  ],
  // RES is drawn too (fix wave 2026-10-16): the engine feeds the cascade's
  // output back (Effects.hpp), so RES lifts the peaks between the notches (and
  // makes the notches shallower) — the curve used to ignore it, and moving RES
  // changed nothing here.
  Hero: (v) => (
    <ResponseCurveGraph
      dbRange={16}
      curves={[
        { at: (f) => phaserResDb(v[P.centerHz] * Math.pow(2, -2 * v[P.depth]), v[P.stages], v[P.modFeedback], f), emphasis: 'ghost' },
        { at: (f) => phaserResDb(v[P.centerHz] * Math.pow(2, 2 * v[P.depth]), v[P.stages], v[P.modFeedback], f), emphasis: 'ghost' },
        { at: (f) => phaserResDb(v[P.centerHz], v[P.stages], v[P.modFeedback], f), emphasis: 'main' },
      ]}
    />
  ),
  anim: (v, src) => ({
    kind: 'phaser',
    rateHz: v[P.rateHz],
    depth: v[P.depth],
    centerHz: v[P.centerHz],
    stages: v[P.stages],
    feedback: v[P.modFeedback],
    spectrum: src?.gen.mode === GEN_MODES.white ? 'white' : 'pink',
  }),
  heroBadge: ANALYTIC,
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the phaser’s dips is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'This curve is worked out from the phaser’s math, not measured.',
  heroCaption: (v) =>
    `${v[P.stages]} stages ≈ ${Math.floor(v[P.stages] / 2)} notches, UNEVENLY spaced (set by phase, not by a delay time) — a phaser is not a delay.`,
  checks: [
    {
      question: 'A 6-stage phaser gives you roughly how many notches?',
      options: ['6', '3', '12'],
      correctIdx: 1,
      reveal:
        'Each PAIR of all-pass stages creates one notch where the shifted copy cancels the dry sound, so 6 stages make about 3 notches, unevenly spaced. More stages make a thicker sweep.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'Stages and notches are not one-to-one: each notch takes more than one stage. Set the sweep to STATIC, step STAGES and count the dips on OUT.',
        2: 'More notches than stages is too many. Set the sweep to STATIC and STAGES to 6, then count the dips on OUT.',
      },
      wrongHint: 'Set the sweep to STATIC, then tap through STAGES and count the dips in the curve.',
    },
    {
      question: 'A phaser shifts ____, while a flanger shifts ____.',
      options: ['time · phase', 'phase · time', 'pitch · level'],
      correctIdx: 1,
      reveal:
        'The phaser\u2019s all-pass stages shift PHASE by a different amount at each frequency, which makes a few uneven notches. The flanger delays the copy in TIME, which makes an even comb. They are related effects, but they work differently and sound different.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'Think about which lab has a delay at all: the flanger’s CENTER is set in ms, but the phaser’s CENTER is set in Hz.',
        2: 'Neither one is mainly about pitch or level: both carve notches. Ask what each does to its copy of the sound.',
      },
      wrongHint: 'Open LAB NOTES in each lab: the first lines say how the effect works.',
    },
  ],
};
export const PhaserLabScreen = () => <FxLabScreen config={phaserConfig} />;

// ────────────────────────────────────────────────── LAB 7 · Compression ──
const compConfig: FxLabConfig = {
  labId: 'compression',
  guide: compressionScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The drawing shows what you would hear: drag THRESH and watch each sound event on OUT get turned down and the GR graph dip. On SOUND EVENT 1 kHz and SINE 440 Hz, GR shows the MODEL value.',
  fxId: FX.comp,
  title: 'COMPRESSION LAB',
  subtitle: 'Threshold · Ratio · Attack · Release',
  intro:
    'Above the threshold, the compressor turns the sound down. The ratio sets how much, and you can see it as the bend in the transfer curve below. ' +
    'While the sound plays, the GR meter is LIVE: it shows the real gain reduction being applied to the sound right now.',
  // NEW COPY 2026-10-16 (grading fix) — owner review. Pre-review 2026-12-01:
  // no arrow in the sentence (rule 33), and the GR graph by its on-screen name.
  // Owner review 2026-12-01: the display and the GR graph share ONE time base,
  // one NOW bar sweeping left to right (fxAnim CompFlow).
  // Owner 2026-12-02 ("Yes, use BURST"): the lab opens on the 50 ms BURST;
  // Owner 2026-12-03: the TARGET line is gone (it read as a second threshold);
  // the dashed THRESH line runs across IN and OUT at one height.
  // Owner 2026-12-03 ("this does not read well anymore"): short sentences,
  // one idea each. Same day, the ADSR note ("Real ADSR, true GR"): the note's
  // three parts in plain words, and what a slow ATTACK does to its loud start.
  exploreCaption:
    'The compressor turns down only the part of the sound that goes over THRESH. Drag THRESH lower: the sound goes further over it, so more is turned down. ' +
    'The sound flows from left to right: IN, through COMP, and OUT. ' +
    'With SOUND EVENT 1 kHz, each note plays twice: first as it is, while a white NOW line sweeps it on IN, then again through the compressor, while the NOW line sweeps it on OUT. The note has three parts: a short loud start, a quieter held part, and a fade at the end. The CLICK travels through, left to right. With SINE 440 Hz and PINK NOISE, a NOW bar sweeps across. ' +
    'Height shows level in dB. The dashed THRESH line is at the same level on IN and OUT. The dotted ORIGINAL PEAK line on OUT shows how high the loud start reached going in. ' +
    'The GR graph stays at 0 dB, where nothing is turned down, until the sound goes over THRESH (a hard knee). Then the ATTACK time begins and the graph dips. ' +
    'THRESH and RATIO set how deep it dips. ATTACK sets how fast it gets there: at 50 ms PUNCH the loud start gets through and the held part after it is turned down. RELEASE sets how fast it climbs back.',
  // A steady source holds GR still, so the SPEED tray has nothing to show.
  exploreCaptionBySource: {
    // "the CLICK", not "CLICK 120" (owner 2026-11-25, click tempo): its label
    // follows the tempo the student sets.
    'SINE 440 Hz': 'SINE 440 Hz source: a steady tone with peaks at −20 dBFS. Push it over the threshold and GR settles at one value and stays there, flat on the GR graph; the dotted ORIGINAL PEAK line is how high the signal peaked going in, before anything was turned down. SPEED only shows clearly on a sound that starts and stops: choose the SOUND EVENT.',
    'PINK NOISE': 'PINK NOISE source: a steady hiss peaking near −20 dBFS, with no hits, so GR hovers around one value; the dotted ORIGINAL PEAK line is how high the signal peaked going in, before anything was turned down. SPEED only shows clearly on a sound that starts and stops: choose the SOUND EVENT.',
  },
  // CLICK FIRST (owner 2026-09-11). A steady 440 Hz sine against a fixed
  // threshold produces CONSTANT gain reduction, so the GR meter lights and then
  // sits perfectly still — correct behaviour that reads as a broken meter, and
  // did: "ladder does not animate or move". The click gives the reduction
  // something to do, so a student who presses play sees the compressor working
  // on the first try. The lab already assumed it — its own attack question says
  // "A/B FAST against PUNCH on the click" — the default just never matched.
  // The sine stays one tap away; it is the better source for hearing STEADY
  // reduction, which is a different lesson.
  // BURST FIRST (owner 2026-12-02, "Yes, use BURST"): the 5 ms CLICK is over
  // before any ATTACK slower than 0.5 ms can act, so only FAST showed. The
  // engine's 50 ms tone burst gives every SPEED setting its own GR (THRESH
  // −40, 4:1, RELEASE 30: 0.5 ms 14.6 dB, 5 ms 12.7, 25 ms 8.1, 100 ms 1.5;
  // paced to one every 3 s since owner 2026-12-02).
  // 2026-12-03: the SOUND EVENT is now one 1 kHz note with a real ADSR shape
  // (numbers table: walks/compressionWalk.ts); the lines above are history.
  sources: [SRC_BURST_1K, srcClick(120), srcSine(440), SRC_PINK],
  params: [
    {
      label: 'THRESHOLD', short: 'THRESH', paramId: P.thresholdDb, lessonKey: 'threshold',
      // Down to -50 (owner 2026-09-11). The old floor of -40 capped how far the
      // learner could push the threshold INTO the signal, which capped how much
      // gain reduction they could ever produce — and the GR ladder along with
      // it. A lower threshold means more of the source sits above it, so the
      // reduction deepens and the meter has more to show.
      choices: [-50, -40, -30, -20, -10].map((t) => ({ label: `${t} dB`, value: t })),
      // −40, not −30 (D41 fix 2026-11-01). The CLICK 120 default is a 5 ms
      // ping: at ATTACK 5 ms the engine's detector peaks at only −32.7 dBFS
      // on it, so at −30 the live GR sat at 0.0 on first play — the opposite
      // of what the click default above exists for. At −40 GR kicks ~5.5 dB
      // on each hit and falls back to 0.0 (Effects.hpp DynamicsEffect,
      // re-run sample by sample in test/screenGuide_compression_20261031).
      // Owner 2026-12-05: −30 for a while, then back to −40 ("it sounds no different in volume before
      // and after compression": at −30 the held part was only 2 dB over and dropped 1.5 dB). At −40 / 4:1
      // the loud start goes 20 dB over (turned down 15), the held part 12 dB over (turned down 9).
      initial: -40,
      // The teaching fader: ride the threshold through the −20 dBFS source and
      // watch measured GR appear on the bezel the moment you cross it.
      // The fader spans the chips, so its floor moves with them.
      fader: { min: -50, max: -10, snap: Math.round, format: (v) => `${minusSign(Math.round(v))} dB` },
    },
    {
      label: 'RATIO', paramId: P.ratio, lessonKey: 'ratio',
      // CMP-02 (owner 2026-11-15: "build waves 1 thru 3", D62): plain words, not
      // studio slang (GLUE, LIMIT, "workhorse", "squash").
      choices: [
        { label: '2:1 GENTLE', value: 2, blurb: 'Gentle: 2 dB over the threshold comes out 1 dB over. A common starting point for a whole mix.' },
        { label: '4:1 MEDIUM', value: 4, blurb: 'Medium: clear control that still sounds natural. Many channels start here.' },
        { label: '8:1 STRONG', value: 8, blurb: 'Strong: the level barely rises past the threshold. You can hear this one working.' },
        { label: '20:1 ALMOST A WALL', value: 20, blurb: 'Almost a wall: very little gets past the threshold. Here a compressor acts like a limiter.' },
      ],
      // Owner 2026-12-05: "lower the default ratio to 2:1", then later the same day
      // "increase ratio now to 4:1"; THRESH back to −40: GR PEAK 15.0, held part 9 dB.
      initial: 4,
      // Its own slider (owner 2026-12-02): 1:1 (no change) to 20:1, log taper (D75).
      fader: {
        min: 1, max: 20, log: true, snap: compRatioSnap,
        format: (v) => `${compNum(v)}:1 ${compRatioWord(v)}`,
        formatShort: (v) => `${compNum(v)}:1`,
      },
    },
    {
      label: 'ATTACK', paramId: P.attackMs, lessonKey: 'attack', hint: 'how fast it grabs',
      choices: [
        { label: '0.5 ms FAST', value: 0.5, blurb: 'Turns the sound down almost at once, even the loud start of a note. A drum hit can sound duller.' },
        { label: '5 ms', value: 5, blurb: 'Quick, but not instant: a little of the loud start gets through first.' },
        { label: '50 ms PUNCH', value: 50, blurb: 'Slower: part of the loud start gets through before it is fully turned down, so a hit keeps its punch.' },
        { label: '100 ms', value: 100, blurb: 'Slow: the loud start gets through, and the held part comes out loud at first. Then it is turned down little by little, over about 0.2 seconds.' },
      ],
      // Opens at 0.5 ms FAST (owner 2026-12-03, rule 50: "at 20:1 ... the
      // waveform up top should not be going past the threshold level"): at
      // 5 ms the start of each sound event got through, so RATIO's wall never showed.
      initial: 0.5,
    },
    {
      label: 'RELEASE', paramId: P.releaseMs, lessonKey: 'release', hint: 'how fast it lets go',
      choices: [
        { label: '30 ms', value: 30 },
        { label: '120 ms', value: 120 },
        { label: '500 ms', value: 500 },
      ],
      // Owner 2026-12-02 (picked "Start RELEASE at 30 ms + burst shading"): at
      // 30 ms the GR is back at 0 dB before the next burst, so each burst
      // makes ONE dip under it. At 120 ms it was still letting go when the
      // next burst came, and the graph read as a sawtooth.
      initial: 30,
    },
    {
      label: 'MAKEUP', paramId: P.makeupDb, lessonKey: 'makeup_gain',
      choices: [
        { label: '0 dB', value: 0 },
        { label: '+6 dB', value: 6 },
      ],
      initial: 0,
      // Its own slider (owner 2026-12-02): 0 to +12 dB in half steps; 0 dB is
      // its honest home (nothing added).
      fader: { min: 0, max: 12, snap: (v) => Math.round(v * 2) / 2, format: compMakeupText, home: 0 },
    },
  ],
  bezel: [
    { k: 'THRESH', paramId: P.thresholdDb, caption: 'acts above' },
    { k: 'RATIO', paramId: P.ratio, caption: 'how hard' },
  ],
  // The time constants share one tray (attack × release = the envelope).
  dockGroups: [
    {
      // "ATK/REL 5/120ms" — the readout names both times and their unit
      // ("ENV 5·120" was shorthand; art grading 2026-10-16).
      // CMP-02 (owner 2026-11-15, D62): the key says what the pair is (SPEED);
      // each section head in the tray says what its half does (`hint`).
      id: 'env', label: 'SPEED', paramIds: [P.attackMs, P.releaseMs], lessonKey: 'attack',
      valueLabel: (v) => `${v[P.attackMs]}/${v[P.releaseMs]}ms`,
    },
  ],
  Hero: (v, src) => (
    <TransferCurveGraph
      mode="compressor"
      thresholdDb={v[P.thresholdDb]}
      ratio={v[P.ratio]}
      makeupDb={v[P.makeupDb]}
      sourcePeakDb={src?.steadyPeakDb}
    />
  ),
  anim: (v, src) => ({
    kind: 'dynamics',
    mode: 'compressor',
    thresholdDb: v[P.thresholdDb],
    ratio: v[P.ratio],
    rangeDb: -40,
    ceilingDb: -12,
    makeupDb: v[P.makeupDb],
    attackMs: v[P.attackMs],
    releaseMs: v[P.releaseMs],
    holdMs: 0, // a compressor has no hold
    // The REAL click (D41 J4, 2026-11-01): with the 90 ms drum-hit model the
    // drawing clamped ~14 dB of GR while the live meter kicked ~5.5 dB on the
    // same settings. Drawn as the generator's 5 ms ping, the drawing runs the
    // engine's detector on the engine's input: its GR peak now equals the
    // meter's. What is DRAWN is the output, though, and at ATTACK 5 ms the
    // spike only drops ~1 dB (GR peaks as the click ends, after its loudest
    // moment) — the guide says so in words.
    signal: dynSignalOf(src, true),
  }),
  heroBadge: 'TRANSFER CURVE — CALCULATED · GR METER — LIVE',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the compressor uses the math that makes the sound. GR is live while the sound plays.',
  curveNote: 'This curve is worked out from your settings; the GR meter above measures the live audio.',
  heroCaption: (v) =>
    `Above ${minusSign(v[P.thresholdDb])} dB, every ${v[P.ratio]} dB in becomes 1 dB out. The source peaks at −20 dBFS — ` +
    (v[P.thresholdDb] < -20
      ? 'over the threshold, so a steady tone is turned down. A short CLICK is sensed lower than its peak (the attack time smooths it), so it can stay under: the live GR readout shows what really happens. On SINE 440 Hz the curve marks the tone’s peak at SOURCE. GR reads a little less than the curve shows, because the level sensor reads just under the peak (further under with a slow ATTACK and a fast RELEASE).'
      : 'below the threshold, so nothing happens (drop the threshold).'),
  pollGr: 'comp',
  // Sound off: the GR the engine settles at on the steady tone — its own
  // detector (ATTACK / RELEASE) on the real sine, then GR = over × (1 − 1/ratio)
  // (Effects.hpp; compSineGr.ts) — shown marked MODEL; a click or noise has no
  // steady level, so no model there. Pre-review 2026-12-01: the static law
  // read 7.5 where the live readout and the NOTICE say about 7 (the detector
  // rides just under a sine's peak); the drawing's GR graph shows this number.
  // Owner 2026-12-03 ("Vertical GR meter on far right does not show
  // anything"): on the BURST the model is GR PEAK, the drawing's own number.
  grModel: (v, src) =>
    src.steadyPeakDb != null
      ? compSineGrDb(v[P.thresholdDb], v[P.ratio], v[P.attackMs], v[P.releaseMs], src.gen?.frequency ?? 440, src.steadyPeakDb)
      : src.walkKey === 'burst'
        ? compBurstGrPeakDb(v[P.thresholdDb], v[P.ratio], v[P.attackMs], v[P.releaseMs])
        : undefined,
  checks: [
    {
      question: 'The GR meter reads 0 dB while audio plays. What does that tell you?',
      options: [
        'The compressor is broken or bypassed',
        'The signal stays below the threshold',
        'The ratio is set too high to act',
      ],
      correctIdx: 1,
      reveal:
        'No gain reduction = nothing crossed the threshold. A compressor only acts ABOVE it. Lower THRESH into the signal and watch GR rise.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'GR can also read 0 dB when the compressor is working. Drag THRESH down through the source’s level and watch GR.',
        2: 'A higher RATIO only acts harder once the sound crosses THRESH; it never stops the compressor from acting.',
      },
      wrongHint: 'Drag the THRESH slider down through the source\u2019s level.',
    },
    {
      question: 'You want to keep the drum\u2019s HIT but control its ring. Which attack?',
      options: [
        '0.5 ms FAST, to turn everything down at once',
        '50 ms PUNCH, to let the hit through first',
        'Any attack: attack doesn\u2019t affect the hit',
      ],
      correctIdx: 1,
      reveal:
        'Attack sets how fast the compressor turns the sound down. It is a speed, not a wait: at 50 ms the gain reduction builds slowly, so most of the hit gets through (the punch), while the ring after it is turned down. A fast attack dulls the hit itself.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'The fastest attack turns down the very first instant too, so the hit itself gets dulled.',
        2: 'Attack is exactly the control that decides what happens to the start of each hit.',
      },
      wrongHint: 'Open the SPEED tray and compare 0.5 ms FAST with 50 ms PUNCH on SOUND EVENT 1 kHz.',
    },
  ],
};
export const CompressionLabScreen = () => <FxLabScreen config={compConfig} />;

// ───────────────────────────────────────────────────────── LAB 8 · Gate ──
/** THE GATE'S SOUND EVENT (2026-12-04, to the Compression standard): one
 *  1 kHz note FOLLOWED BY A QUIET PART, 1.3 s long, one every 3 s. A gate
 *  needs a loud part to let through and a quiet part to turn down; the 5 ms
 *  CLICK has only silence after it, so RANGE, HOLD and RLS showed nowhere
 *  (they were locked "with sound"). FxLabScreen paces it and writes its level
 *  in 15 ms steps (paceMs, paceOnMs, paceEnv); the shape and every number are
 *  gateEventGr.ts, the one the display draws. Its `walkKey` is 'burst', the
 *  SOUND EVENT's own key in the source help and in the walks. */
const GATE_EVENT_ENV = gateEventSchedule();
const SRC_GATE_EVENT = {
  label: 'SOUND EVENT 1 kHz',
  short: 'EVENT',
  gen: { mode: GEN_MODES.sine, frequency: 1000, levelDb: GATE_EVENT_PEAK_DB + GATE_EVENT_ENV.startDb },
  paceMs: 3000,
  paceOnMs: GATE_EVENT_ENV.offMs,
  paceEnv: GATE_EVENT_ENV,
  walkKey: 'burst',
  blurb: 'One 1 kHz note followed by a quiet part, once every 3 seconds, with silence between. The note is the sound a gate should let through. The quiet part stands for the hum or room noise left after a note: the sound a gate should turn down.',
};
// The CLICK and the PINK NOISE in the gate's own words: the shared lines speak of echoes, tails and "a tone
// change", which are not this lab's subject (found reading the SOURCE row on screen, 2026-12-04).
const GATE_CLICK_BLURB = 'A 5 ms click with silence after it, so nothing quiet follows for the gate to turn down.';
// Two lines on a phone (four checks 2026-12-05, as the Stereo blurbs): a third line pushes the open SOURCE
// row up until the step 6 card has no room under the GR graph.
const GATE_PINK_BLURB = 'A hiss near −30 dB whose level keeps moving, so the gate can open and close over and over.';
const gateConfig: FxLabConfig = {
  labId: 'gate',
  guide: gateScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The drawing shows what you would hear. Watch each sound event go in at IN and come out at OUT. The GR graph under OUT shows how far the gate turns it down. GR shows the MODEL value.',
  fxId: FX.gate,
  title: 'GATE LAB',
  subtitle: 'Threshold · Range · Hold · Release',
  intro:
    'A gate turns down the sound that is UNDER the threshold and lets through the sound that is over it. ' +
    'The SOUND EVENT is a note followed by a quiet part: a well-set gate lets the note through and turns the quiet part down.',
  // 2026-12-04: one caption true on every source, then a line for the source chosen.
  exploreCaption:
    'The sound travels left to right: in at IN, through GATE, out at OUT. THRESH is the dashed line: the gate opens when the sound goes over it. ' +
    'Under OUT, the GR graph shows how far the gate turns the sound down: at 0 dB the gate is open, and RANGE sets how far down the graph goes when the gate is closed. ' +
    'HOLD and RLS (RELEASE) set when and how fast the gate closes.',
  captionExtra: (_v, src) =>
    src.walkKey === 'burst'
      ? 'SOUND EVENT 1 kHz: a note followed by a quiet part, once every 3 seconds.'
      : src.gen.mode === GEN_MODES.click
        ? 'CLICK: 5 ms long with silence after it, so there is nothing quiet to turn down. This gate takes a moment to open, and the click is over before it is fully open, so the click comes out quieter. GR PEAK shows how much quieter. At THRESH −24 dB or higher, the click ends before the gate opens at all. Choose SOUND EVENT 1 kHz to see RANGE, HOLD and RLS work.'
        : 'PINK NOISE: a hiss whose level keeps moving a little. With THRESH at −30 dB, RLS at 20 ms and HOLD at 0 ms the gate opens and closes over and over (chatter). HOLD 300 ms stops it.',
  // THE SOUND EVENT FIRST (2026-12-04): the source that shows every control.
  sources: [SRC_GATE_EVENT, { ...srcClick(90), blurb: GATE_CLICK_BLURB }, { ...SRC_PINK, blurb: GATE_PINK_BLURB }],
  // The gate's ATTACK is written, not inherited (D41 fix 2026-11-01). The
  // engine default (Effects.hpp DynamicsEffect `attackMs_{10.0}`) is slower
  // than the lab's 5 ms click: its detector peaked at only −37.6 dBFS, so at
  // the default THRESH −35 the gate never opened on the click. At 1 ms the
  // detector reaches ≈ −24.6 dBFS and the gate opens on each click. The
  // display's model uses the same 1 ms (gateEventGr.ts GATE_ATTACK_MS).
  fixed: [{ paramId: P.attackMs, value: 1 }],
  params: [
    {
      label: 'THRESHOLD', short: 'THRESH', paramId: P.thresholdDb, lessonKey: 'threshold',
      // Same minus sign as RANGE beside it on the bezel.
      choices: [-50, -35, -20].map((t) => ({ label: `−${Math.abs(t)} dB`, value: t })),
      initial: -35,
      // The teaching fader: on the SOUND EVENT, −50 to −46 dB is under the quiet
      // part (too low), −45 to −29 dB between it and the note (right), −28 to
      // −21 dB over the held part (too high), −20 dB over everything.
      fader: { min: -50, max: -20, snap: Math.round, format: (v) => `−${Math.abs(Math.round(v))} dB` },
    },
    {
      label: 'RANGE (FLOOR)', short: 'RANGE', paramId: P.rangeDb, lessonKey: 'range',
      choices: [
        { label: '−20 dB GENTLE', value: -20, blurb: 'Closed = 20 dB quieter, not silent: the quiet part is still heard, turned down. Natural on drums.' },
        { label: '−40 dB', value: -40, blurb: 'Closed = 40 dB quieter: the quiet part is very faint.' },
        { label: '−70 dB SILENCE', value: -70, blurb: 'Closed = gone. The cleanest gaps between notes, but any chatter is easy to hear.' },
      ],
      initial: -40,
    },
    {
      // 0 / 100 / 300 ms (2026-12-04; was 0 / 10 / 100, opening at 10): every
      // value must look different (rule 45). On a display that shows the whole
      // 1.3 s sound event, 10 ms is one seventh of a unit: the same picture as
      // 0. 100 ms and 300 ms each move the close visibly, and 0 ms opens the
      // lab so the first HOLD step has a plain "before".
      label: 'HOLD', paramId: P.holdMs, lessonKey: 'hold',
      choices: [0, 100, 300].map((ms) => ({ label: `${ms} ms`, value: ms })),
      initial: 0,
    },
    {
      label: 'RELEASE', short: 'RLS', paramId: P.releaseMs, lessonKey: 'release',
      choices: [
        { label: '20 ms FAST', value: 20 },
        { label: '100 ms', value: 100 },
        { label: '500 ms', value: 500 },
      ],
      initial: 100,
    },
  ],
  bezel: [
    { k: 'THRESH', paramId: P.thresholdDb, caption: 'opens above' },
    { k: 'RANGE', paramId: P.rangeDb, caption: 'how far down' },
  ],
  Hero: (v) => (
    // NO sourcePeakDb. A gate acts on what a sound falls to, which a peak
    // marker cannot express.
    <TransferCurveGraph mode="gate" thresholdDb={v[P.thresholdDb]} rangeDb={v[P.rangeDb]} />
  ),
  anim: (v, src) => ({
    kind: 'dynamics',
    mode: 'gate',
    thresholdDb: v[P.thresholdDb],
    ratio: 4,
    rangeDb: v[P.rangeDb],
    ceilingDb: -12,
    makeupDb: 0,
    // The gate attack the engine RUNS: this lab exposes no ATTACK control,
    // but `fixed` above writes param 3 = 1 ms on every start (D41 fix
    // 2026-11-01). The display's model uses the same 1 ms.
    attackMs: 1,
    releaseMs: v[P.releaseMs],
    holdMs: v[P.holdMs],
    // The SOUND EVENT, the real 5 ms CLICK, or the noise (fxAnim GateFlow).
    signal: dynSignalOf(src, true),
  }),
  heroBadge: 'TRANSFER CURVE — CALCULATED · GR METER — LIVE WHILE PLAYING',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This picture is a model of the gate, from your settings. GR is live while the sound plays.',
  curveNote: 'This curve is worked out from your settings; the GR meter above is live only while the sound plays.',
  heroCaption: (v) =>
    `Below −${Math.abs(v[P.thresholdDb])} dB the closed gate turns the output down by ${Math.abs(v[P.rangeDb])} dB. ` +
    (v[P.rangeDb] <= -70 ? 'A drop to full silence can sound sudden. A partial RANGE usually sounds more natural.' : 'A partial RANGE keeps a little of the room sound.'),
  pollGr: 'gate',
  // With nothing measured, the GR the settings are designed to give, marked
  // MODEL: the display's own GR PEAK (fxAnim GateFlow shows the same number),
  // on every source.
  grModel: (v, src) =>
    src.walkKey === 'burst'
      ? gateEventGrPeakDb(v[P.thresholdDb], v[P.rangeDb], v[P.holdMs], v[P.releaseMs])
      : src.gen.mode === GEN_MODES.click
        ? gateClickGrPeakDb(v[P.thresholdDb], v[P.rangeDb], v[P.holdMs], v[P.releaseMs], clickPeriodMs(src.gen.clickBpm))
        : gateNoiseStats(v[P.thresholdDb], v[P.rangeDb], v[P.holdMs], v[P.releaseMs]).deepestDb,
  checks: [
    {
      question: 'A gate and a compressor both use a threshold. What\u2019s the difference?',
      options: [
        'A gate works BELOW the threshold; a compressor works ABOVE it',
        'A gate is just a faster kind of compressor',
        'A compressor mutes sound; a gate squashes it',
      ],
      correctIdx: 0,
      reveal:
        'Opposite sides of the threshold: the compressor turns loud sound down; the gate turns quiet sound down (bleed, hum, room noise) and lets loud sound through untouched.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Speed is not the difference: both have attack and release. Look at which side of the threshold each one works on.',
        2: 'That swaps the two: the gate is the one that can close down to near silence.',
      },
      wrongHint: 'Open DESIGNED RESPONSE in LAB NOTES. On which side of the threshold does the gate change the sound?',
    },
    {
      question: 'The gate opens and closes rapidly on a fading note: chatter. What stops it?',
      options: [
        'Enough HOLD to last through the wobbles',
        'More RANGE, so it closes deeper',
        'A higher threshold to cut the note off sooner',
      ],
      correctIdx: 0,
      reveal:
        'Chatter is the gate flickering open and shut while the sound hovers at the threshold. HOLD keeps the gate open through the wobbles, which stops it; a longer release only makes the gate close more gently.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'More RANGE only makes each close deeper, so the flicker gets worse, not better.',
        2: 'A higher threshold closes the gate sooner on the fading end of the note: the note is cut short and the flicker stays.',
      },
      wrongHint: 'Chatter is the gate flickering while the level hovers at the threshold. Choose PINK NOISE, set THRESH to −30 dB and RLS to 20 ms FAST, then compare HOLD 0 ms with HOLD 300 ms on the GR graph.',
    },
  ],
};
export const GateLabScreen = () => <FxLabScreen config={gateConfig} />;

// ────────────────────────────────────────────────────── LAB 9 · Limiter ──
/** THE LIMITER'S SOUND EVENT (2026-12-04, to the Compression and Gate
 *  standard): one 1 kHz note with a LOUD START and a quieter held part, 0.8 s
 *  long, one every 3 s. A limiter catches the peaks of a sound and leaves the
 *  rest alone; the 5 ms CLICK is all peak and the SINE has none, so neither
 *  showed both. FxLabScreen paces it and writes its level in 15 ms steps
 *  (paceMs, paceOnMs, paceEnv); the shape and every number are
 *  limiterEventGr.ts, the one the display draws. Its `walkKey` is 'burst', the
 *  SOUND EVENT's own key in the source help and in the walks. */
const LIMIT_EVENT_ENV = limitEventSchedule();
const SRC_LIMIT_EVENT = {
  label: 'SOUND EVENT 1 kHz',
  short: 'EVENT',
  gen: { mode: GEN_MODES.sine, frequency: 1000, levelDb: LIMIT_EVENT_PEAK_DB + LIMIT_EVENT_ENV.startDb },
  paceMs: 3000,
  paceOnMs: LIMIT_EVENT_ENV.offMs,
  paceEnv: LIMIT_EVENT_ENV,
  walkKey: 'burst',
  blurb: 'One 1 kHz note, once every 3 seconds, with silence between. It has a short loud start and a quieter held part, like a struck note. The loud start is the kind of peak a limiter is there to turn down.',
};
// The other sources in the limiter's own words: the shared lines speak of echoes, tails and "a tone change".
const LIMIT_CLICK_BLURB = 'A 5 ms click with silence after it: one short peak and nothing else. It is good for watching GR climb back between clicks.';
const LIMIT_SINE_BLURB = 'A steady tone at one level, −20 dBFS. GR stays at the amount the tone is over the ceiling.';
const LIMIT_PINK_BLURB = 'A hiss whose level keeps moving a little under −20 dBFS. GR moves with it.';
const limiterConfig: FxLabConfig = {
  labId: 'limiter',
  guide: limiterScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The drawing shows what you would hear. Watch each sound event go in at IN and come out at OUT. The GR graph under OUT shows how far the limiter turns it down. GR shows the MODEL value.',
  fxId: FX.limiter,
  title: 'LIMITER LAB',
  subtitle: 'Brickwall · Ceiling · GR',
  intro:
    'A limiter turns down the sound that goes OVER the ceiling and lets through the sound that is under it. ' +
    'The SOUND EVENT is a note with a loud start: a well-set limiter turns the loud start down and leaves the rest of the note alone.',
  // 2026-12-04: one caption true on every source, then a line for the source chosen (as the Gate lab).
  exploreCaption:
    'The sound travels left to right: in at IN, through LIMIT, out at OUT. CEILING is the dashed line: sound over it is turned down to it. ' +
    'Under OUT, the GR graph shows how far the limiter turns the sound down: at 0 dB nothing is turned down. ' +
    'RLS (RELEASE) sets how fast the graph climbs back to 0 dB after a loud moment.',
  captionExtra: (_v, src) =>
    src.walkKey === 'burst'
      ? 'SOUND EVENT 1 kHz: a note with a loud start, once every 3 seconds.'
      : src.gen.mode === GEN_MODES.click
        ? 'CLICK: 5 ms long, with silence after it. This limiter cannot look ahead, so the first moments of a click can come out a few dB over the ceiling before they are turned down.'
        : src.steadyPeakDb != null
          ? 'SINE 440 Hz: a steady tone at −20 dBFS. GR stays at the amount the tone is over the ceiling, so RLS has nothing to show. Pick SOUND EVENT 1 kHz to see RLS work.'
          : 'PINK NOISE: a hiss whose level keeps moving a little under −20 dBFS. GR moves with it.',
  // THE SOUND EVENT FIRST (2026-12-04; before it CLICK first, LIM-05, owner
  // 2026-11-15): the source that shows both controls. The CLICK, the steady
  // tone and the noise are one tap away.
  sources: [SRC_LIMIT_EVENT, { ...srcClick(120), blurb: LIMIT_CLICK_BLURB }, { ...srcSine(440), blurb: LIMIT_SINE_BLURB }, { ...SRC_PINK, blurb: LIMIT_PINK_BLURB }],
  params: [
    {
      label: 'CEILING', paramId: P.ceilingDb, lessonKey: 'ceiling',
      choices: [
        { label: '−15 dB', value: -15 },
        { label: '−25 dB', value: -25 },
        { label: '−35 dB', value: -35 },
        { label: '−45 dB SQUASH', value: -45 },
      ],
      initial: -25,
      // The teaching fader: push the ceiling down through the −20 dBFS source
      // and watch constant GR climb on the bezel.
      fader: { min: -45, max: -15, snap: Math.round, format: (v) => `${minusSign(Math.round(v))} dB` },
    },
    {
      label: 'RELEASE', short: 'RLS', paramId: P.releaseMs, lessonKey: 'release',
      choices: [
        { label: '30 ms', value: 30 },
        { label: '120 ms', value: 120 },
        { label: '500 ms', value: 500 },
      ],
      // 30 ms opens the lab (2026-12-04; was 120): the first picture shows the
      // limiter's whole idea, the loud start turned down and the rest of the
      // note untouched; at 120 ms the start of the held part was still held down.
      initial: 30,
    },
  ],
  bezel: [
    { k: 'CEIL', paramId: P.ceilingDb, caption: 'top level' },
    { k: 'RLS', paramId: P.releaseMs, caption: 'let-go time' },
  ],
  Hero: (v, src) => (
    <TransferCurveGraph mode="limiter" thresholdDb={v[P.ceilingDb]} ceilingDb={v[P.ceilingDb]} sourcePeakDb={src?.steadyPeakDb} />
  ),
  anim: (v, src) => ({
    kind: 'dynamics',
    mode: 'limiter',
    thresholdDb: v[P.ceilingDb],
    ratio: 20,
    rangeDb: -40,
    ceilingDb: v[P.ceilingDb],
    makeupDb: 0,
    // "this lab’s limiter is a fast peak limiter" (the lab's own note) — the
    // ceiling is not negotiable, so the attack is effectively instant.
    // The `aA` line in Effects.hpp DynamicsEffect::processStereo (currently
    // :385) forces 0.1 ms in LimiterMode regardless of param 3, so
    // that is what the drawing depicts.
    attackMs: 0.1,
    releaseMs: v[P.releaseMs],
    holdMs: 0, // a limiter has no hold
    // The SOUND EVENT, the real 5 ms CLICK, the steady tone or the noise (fxAnim LimitFlow).
    signal: dynSignalOf(src, true),
  }),
  heroBadge: 'TRANSFER CURVE — CALCULATED · GR METER — LIVE WHILE PLAYING',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This picture is a model of the limiter, from your settings. GR is live while the sound plays.',
  curveNote: 'This curve is worked out from your settings; the GR meter above is live only while the sound plays.',
  heroCaption: (v) =>
    `Peaks are turned down to about ${minusSign(v[P.ceilingDb])} dB. This limiter cannot look ahead, so a sharp click can slip a few dB over first, and peaks between samples can poke above too (see ⓘ). The source peaks at −20 dBFS, which is ${
      v[P.ceilingDb] < -20
        ? `${Math.abs(v[P.ceilingDb] + 20)} dB over the ceiling. On a steady tone, GR stays at that amount; on a CLICK, GR jumps at each click and falls back at the RLS speed (watch the meter)`
        : 'not over the ceiling, so it gets through untouched'
    }.`,
  pollGr: 'limiter',
  // With nothing measured, the GR the settings are designed to give, marked
  // MODEL: the display's own GR PEAK (fxAnim LimitFlow shows the same number),
  // on every source.
  grModel: (v, src) =>
    src.walkKey === 'burst'
      ? limitEventGrPeakDb(v[P.ceilingDb], v[P.releaseMs])
      : src.gen.mode === GEN_MODES.click
        ? limitClickGrPeakDb(v[P.ceilingDb], v[P.releaseMs], clickPeriodMs(src.gen.clickBpm))
        : src.steadyPeakDb != null
          ? limitSteadyGrDb(v[P.ceilingDb])
          : limitNoiseGrPeakDb(v[P.ceilingDb], v[P.releaseMs]),
  note: 'This lab’s limiter is a fast peak limiter. It has no true-peak (inter-sample) detection and no lookahead; the lesson (ⓘ) explains both.',
  checks: [
    {
      question: 'A limiter is best described as…',
      options: [
        'A compressor with a very high ratio',
        'A volume control that works faster',
        'An EQ that turns down loud frequencies',
      ],
      correctIdx: 0,
      reveal:
        'At a ratio of ∞:1 the transfer curve goes flat at the ceiling: the input can keep rising, but the output stays there. The limiter is a safety net, so it most often sits LAST in the chain.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'A faster volume fader still lets the next peak through. Look at the curve above the ceiling.',
        2: 'A limiter does not pick frequencies; it acts on the whole level. Picking frequencies is EQ’s job.',
      },
      wrongHint: 'Look at the transfer curve above the ceiling — it is horizontal.',
    },
    {
      question: 'The limiter\u2019s GR meter never moves. What does that mean?',
      options: [
        'The limiter is faulty or switched off',
        'Nothing is reaching the ceiling, which is fine',
        'The ceiling is set too low to work',
      ],
      correctIdx: 1,
      reveal:
        'A limiter only acts when the sound goes over the ceiling. If GR stays at 0, nothing went over it. A healthy mix may never reach the ceiling, and that is fine.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'A fault is not the only reason GR can stay at 0. Drag CEILING down below the signal’s peaks and watch what GR does.',
        2: 'A lower ceiling would make GR move more, not stop it.',
      },
      wrongHint: 'Drag CEILING down below the signal’s peaks and watch GR appear.',
    },
  ],
};
export const LimiterLabScreen = () => <FxLabScreen config={limiterConfig} />;

// ─────────────────────────────────────────────────── LAB 10 · Distortion ──
/** The one source that shows OVERSAMPLING (audit decision 4, 2026-11-05). The
 *  generator's own sine, so no native change. 5 kHz at 48 kHz: the harmonics
 *  past Nyquist fold onto 3, 7, 13 kHz, none of them multiples of 5 kHz. On the
 *  engine's path (Effects.hpp shapeOversampled, re-run sample by sample in
 *  test/dec_A03) HARD (FLAT TOPS)'s folded tones total −29 dBFS OFF, −46 dBFS ON at
 *  +24 dB, and −14 / −36 dBFS at +36 dB. Computed, not heard. */
const DIST_OS_HZ = 5000;
const SRC_SINE_5K = {
  ...srcSine(DIST_OS_HZ),
  label: 'SINE 5 kHz',
  short: '5 kHz',
  blurb: 'A high tone: its harmonics soon pass the top of the audio range, so OVERSAMPLING can be heard on it.',
};

/** Under the rack: which source reveals the OVERSAMPLING key, and what OFF should
 *  do. Since 2026-12-04 the display's FREQUENCY GRAPH draws it too (the purple
 *  ALIASES lines), so the first line says "see and hear". */
function distOsCaption(v: Record<number, number>, src: FxSourceSpec): string {
  if (src.gen.frequency !== DIST_OS_HZ) return 'OVERSAMPLING barely shows on this source: choose SINE 5 kHz to see and hear it.';
  return v[P.oversample] > 0.5
    ? 'OVERSAMPLING ON (CLEAN): most harmonics past the top of the audio range are filtered out. Now try OFF (ALIASING) on HARD (FLAT TOPS) at DRIVE +36 dB.'
    : 'OVERSAMPLING OFF (ALIASING): harmonics past the top of the audio range fold back as new frequencies that are not harmonics of 5 kHz, so this should sound rougher than ON (CLEAN) once DRIVE clips the wave.';
}

const distConfig: FxLabConfig = {
  labId: 'distortion',
  guide: distortionScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The display shows what you would hear: drag DRIVE and watch the tops flatten and the HARMONICS lines appear. No step needs sound.',
  fxId: FX.dist,
  title: 'DISTORTION LAB',
  subtitle: 'Clipping · Odd vs Even · Aliasing',
  intro:
    'Distortion reshapes the wave — and the SHAPE decides the harmonics. Symmetric clipping ' +
    '(same on top and bottom) makes only ODD harmonics; an asymmetric stage (like many single-ended tube stages) adds EVEN ones. ' +
    'Watch the wave change below.',
  exploreCaption: 'With a SINE source, the “grit” you hear is the new harmonics that DRIVE adds when it reshapes the wave.',
  sources: [srcSine(220), SRC_SINE_5K, SRC_PINK],
  captionExtra: distOsCaption,
  params: [
    {
      // The teaching fader FIRST: push the wave into the clipper and watch the
      // flat-topping (and hear the grit) grow with every dB.
      label: 'DRIVE', paramId: P.driveDb, lessonKey: 'saturation',
      choices: [6, 12, 24, 36].map((d) => ({ label: `+${d} dB`, value: d })),
      // Owner 2026-10-16: +24 dB, so the first screen already shows (and
      // plays) the −20 dBFS sine clipping (+4 dB over the 0 dBFS ceiling);
      // +12 dB lifts it only to −8 dBFS, clean gain.
      initial: 24,
      fader: { min: 6, max: 36, snap: Math.round, format: (v) => `+${Math.round(v)} dB` },
    },
    {
      label: 'TYPE', paramId: P.distType, lessonKey: 'hard_clip',
      choices: [
        { label: 'HARD (FLAT TOPS)', value: 0 },
        { label: 'SOFT (ROUNDED)', value: 1 },
        { label: 'TUBE (LOPSIDED)', value: 2 },
      ],
      initial: 0,
    },
    {
      label: 'OVERSAMPLING', paramId: P.oversample, lessonKey: 'oversampling',
      choices: [
        { label: 'ON (CLEAN)', value: 1 },
        { label: 'OFF (ALIASING)', value: 0 },
      ],
      initial: 1,
    },
    {
      label: 'MIX', paramId: P.distMix, lessonKey: 'mix',
      choices: [
        { label: '100%', value: 1 },
        { label: '50% PARALLEL', value: 0.5 },
      ],
      initial: 1,
    },
  ],
  bezel: [
    { k: 'TYPE', paramId: P.distType, caption: 'clip shape' },
    { k: 'DRIVE', paramId: P.driveDb, caption: 'how hard' },
    { k: 'MIX', paramId: P.distMix, caption: 'bent part' },
  ],
  Hero: (v) => (
    <WaveshapeGraph
      type={v[P.distType] === 0 ? 'hard' : v[P.distType] === 1 ? 'soft' : 'tube'}
      driveDb={v[P.driveDb]}
      mix={v[P.distMix]}
    />
  ),
  anim: (v, src) => ({
    kind: 'distortion',
    type: v[P.distType] === 0 ? 'hard' : v[P.distType] === 1 ? 'soft' : 'tube',
    driveDb: v[P.driveDb],
    mix: v[P.distMix],
    // The FREQUENCY GRAPH draws the note's own frequency, and OVERSAMPLING (2026-12-04).
    srcHz: src?.gen.frequency ?? 220,
    oversampling: v[P.oversample] > 0.5,
    srcIsNoise: isNoiseSrc(src),
  }),
  heroBadge: 'WAVESHAPE — TRUE LEVEL: input −20 dBFS (dim) · input × drive before the clip (dashed) · output (amber) · dashed bounds = 0 dBFS',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the clipped wave is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'True level: dim is the −20 dBFS input, dashed is after DRIVE but before the clip, amber is output.',
  heroCaption: (v) => {
    // True level (round 3): the −20 dBFS sine × DRIVE only reaches the 0 dBFS
    // ceiling past +20 dB, so the caption must not claim clipping below it.
    const peak = SOURCE_PEAK_DB + v[P.driveDb];
    // At exactly +20 dB the peak is 1.0 and the hard clipper (x > 1) still
    // cuts nothing, so 0 dBFS belongs to this branch too.
    if (v[P.distType] === 0 && peak <= 0)
      return `DRIVE +${Math.round(v[P.driveDb])} dB lifts the −20 dBFS sine to ${Math.round(peak)} dBFS — ${peak < 0 ? 'still under' : 'right at'} the 0 dBFS ceiling, so the hard clipper has nothing to cut yet: so far DRIVE is just gain. Push past +20 dB to flatten the tops.`;
    // SOFT / TUBE at low DRIVE barely bend the wave (fxDistCaption.ts, audit B21).
    if (v[P.distType] !== 0) {
      const faint = distFaintCaption(v[P.distType] === 2 ? 'tube' : 'soft', v[P.driveDb], SOURCE_PEAK_DB);
      if (faint) return faint;
    }
    return v[P.distType] === 2
      ? 'The top and bottom clip DIFFERENTLY (asymmetric), so even harmonics join the odd ones. This is the “warm” sound of many tube stages.'
      : 'The top and bottom clip the SAME way (symmetric), so only odd harmonics are added. They sound hollow or harsh.';
  },
  note: 'Bitcrush and sample-rate reduction are real effects, but this lab does not draw them — the lesson (ⓘ) explains how they work.',
  checks: [
    {
      question: 'Distortion makes a pure sine tone sound "rich". What was added?',
      options: [
        'More volume, nothing else',
        'New frequencies: harmonics',
        'Reverb tails on each note',
      ],
      correctIdx: 1,
      reveal:
        'Clipping bends the shape of the wave, and that adds new harmonics: multiples of the input frequency that were not there before. Distortion creates new frequencies.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'Turning a sine up never makes it richer: it is still one frequency, only louder.',
        2: 'Distortion adds nothing after the note ends. It changes the shape of each cycle.',
      },
      wrongHint: 'Play the SINE source, raise DRIVE and watch its round tops bend flat. Then listen for the buzz that was not there before.',
    },
    {
      question: 'DRIVE and MIX both change how distorted it sounds. What does each actually do?',
      options: [
        'DRIVE sets how hard it clips; MIX blends in the clean sound',
        'They are the same control, shown twice on the screen',
        'MIX adds more harmonics than DRIVE ever can',
      ],
      correctIdx: 0,
      reveal:
        'DRIVE sets the amount of grit: the harder you push the wave into the clipper, the more it bends and the more harmonics it gains. MIX sets the blend: 50% PARALLEL adds the clean, undriven signal back to the clipped one. Here, at DRIVE +24 dB, the clean copy sits about 20 dB under the distorted one, so the result is about 5 dB quieter and nearly as gritty. In a real mix, engineers often turn the distorted copy down until it sits under the clean one.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'They act at different places, one before the clipper and one after it. Change one at a time and watch OUT.',
        2: 'MIX never pushes the wave harder into the clipper, so it cannot add harmonics by itself. Watch the tops while you change MIX.',
      },
      wrongHint: 'Raise DRIVE for more harmonics and watch the tops flatten, then switch MIX to 50% PARALLEL — the wave gets smaller, but DRIVE still decides the grit.',
    },
  ],
};
export const DistortionLabScreen = () => <FxLabScreen config={distConfig} />;

// ─────────────────────────────────────────────────────── LAB 12 · Phase ──
const PHASE_INV = P.invertR;
const PHASE_DLY = P.delayRms;
const phaseConfig: FxLabConfig = {
  labId: 'phase',
  guide: phaseScreenGuide,
  accuracy: false,
  // Silent learner (S3 example, 2026-11-14): the report's counter-proof,
  // "Phase, Stereo and Distortion have silent recipes that work".
  soundOffLine: 'Sound off? The picture shows what you would hear: set FLIP R to FLIPPED Ø, then set LISTEN to MONO, and watch the two channels cancel.',
  fxId: FX.stereo,
  title: 'PHASE LAB',
  subtitle: 'Polarity vs Phase · Cancellation',
  intro:
    'POLARITY flips the whole wave (180° at every frequency). PHASE is how far each frequency has moved within its own ' +
    'cycle, and a delay moves high frequencies further. POLARITY and PHASE are not the same: the phase scope and CORRELATION below make the ' +
    'difference visible, and setting LISTEN to MONO (L+R) lets you hear it.',
  exploreCaption: 'Play the sine with FLIP R on FLIPPED Ø and LISTEN on MONO (L+R), and you get silence. That is total cancellation: the two channels erase each other.',
  sources: [srcSine(440), SRC_PINK],
  // EVERY PARAM OF A SHARED NODE MUST BE DECLARED HERE. `EffectChain::reset()`
  // only sets param 0 (enabled) to 0 — every other atomic keeps its last
  // written value for the life of the process (Effects.hpp:760). Chorus,
  // flanger and phaser are all FX.mod; phase and stereo are both FX.stereo. So
  // a lab that writes only a SUBSET of its node's params inherits the rest
  // from whichever lab touched them last. Worst case found 2026-09-12: leave
  // the flanger with MIX at 100%, open the PHASER, and mix_=1.0 makes the
  // output the pure all-pass — unity at every frequency, so no notches and no
  // audible phasing at all, while the hero above it draws textbook notches.
  fixed: [
    { paramId: P.widthPct, value: 100 },
    { paramId: P.pan, value: 0 },
    { paramId: P.bassMonoHz, value: 0 },
  ],
  params: [
    {
      // The teaching fader FIRST: sweep the inter-channel delay and watch the
      // Lissajous ellipse tumble — phase as a frequency-dependent time shift.
      // Keys in words (owner 2026-11-15: "build waves 1 thru 3", D62 item
      // PH-01): DELAY R, FLIP R, LISTEN, never DLY R, POL, FOLD.
      label: 'DELAY R (PHASE)', short: 'DELAY R', paramId: PHASE_DLY, lessonKey: 'delay_one_channel',
      choices: [
        { label: '0 ms', value: 0 },
        { label: '0.5 ms', value: 0.5 },
        { label: '2 ms', value: 2 },
        { label: '10 ms', value: 10 },
      ],
      initial: 0,
      // 0 ms IS the neutral state here — the two channels time-aligned. One of
      // only two teaching faders in the whole effect set with an honest home.
      // steps: 100 → the lane's − / + keys move exactly 0.1 ms per tap (PH-06),
      // so 1.1 ms and 2.3 ms are 11 and 23 taps from 0.
      fader: { min: 0, max: 10, snap: (v) => Math.round(v * 10) / 10, format: (v) => `${v} ms`, home: 0, steps: 100 },
    },
    {
      label: 'FLIP R (POLARITY)', short: 'FLIP R', paramId: PHASE_INV, lessonKey: 'invert_polarity',
      choices: [
        { label: 'NORMAL', value: 0 },
        // Ø explained once, in the tray (PH-01).
        { label: 'FLIPPED Ø', value: 1, blurb: 'Ø means flipped upside down: every value of R is multiplied by −1, at every frequency at once.' },
      ],
      initial: 0,
    },
    {
      label: 'LISTEN (MONO-FOLD)', short: 'LISTEN', paramId: P.monoFold, lessonKey: 'mono_fold',
      choices: [
        { label: 'STEREO', value: 0 },
        // SH-76: what MONO means, once, in the tray.
        { label: 'MONO (L+R)', value: 1, blurb: 'L and R added into one channel, as a single speaker plays them.' },
      ],
      initial: 0,
    },
  ],
  bezel: [
    { k: 'FLIP R', paramId: PHASE_INV, caption: 'upside down?' },
    { k: 'DELAY R', paramId: PHASE_DLY, caption: 'R arrives late' },
    { k: 'LISTEN', paramId: P.monoFold, caption: 'one speaker?' },
  ],
  Hero: (v) => <LissajousGraph widthPct={100} invertR={v[PHASE_INV] > 0.5} delayRms={v[PHASE_DLY]} toneHz={440} />,
  anim: (v, src) => ({
    kind: 'stereo',
    flavor: 'phase',
    widthPct: 100,
    pan: 0,
    invertR: v[PHASE_INV] > 0.5,
    delayRms: v[PHASE_DLY],
    monoFold: v[P.monoFold] > 0.5,
    srcIsNoise: isNoiseSrc(src),
  }),
  heroBadge: 'LISSAJOUS + CORRELATION — CALCULATED (440 Hz model)',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the two channels is drawn from the math that makes the sound, not from a meter.',
  // PH-02 (owner 2026-11-15, "build waves 1 thru 3"): the note above the scope
  // now also says what its line means; one line in place of one line.
  curveNote: 'Upright line: L and R match. Flat line: opposite. Scope and CORRELATION are modeled, not measured.',
  // Delay captions scoped 2026-10-31 (two verifiers): on the 440 Hz model the
  // meter reads cos(2π·440·τ), negated when flipped — inverted it is −1.00
  // again at 2.3 ms and +0.99 at 1.1 ms — so a delay caption never claims a
  // value; the comb and "no flip fixes it" belong to full-range sound.
  heroCaption: (v) =>
    v[PHASE_INV] > 0.5 && v[PHASE_DLY] > 0
      ? `Flipped AND delayed ${v[PHASE_DLY]} ms: on this 440 Hz tone the CORRELATION now depends on the delay. On full-range sound like PINK NOISE, some frequencies cancel in mono and others add.`
      : v[PHASE_INV] > 0.5
      ? 'Correlation −1: fold to mono and the two channels CANCEL. A polarity flip is 180° at ALL frequencies.'
      : v[PHASE_DLY] > 0
        ? `A ${v[PHASE_DLY]} ms delay shifts phase MORE at higher frequencies. On full-range sound like PINK NOISE, that causes comb filtering in mono (some frequencies cancel, others add), and no polarity flip fixes every frequency at once. On this one 440 Hz tone, a flip helps only at some delays.`
        : 'Identical channels: a vertical line, correlation +1.',
  checks: [
    {
      question: 'You set FLIP R to FLIPPED Ø and set LISTEN to MONO (L+R), and you hear silence. Why?',
      options: [
        'Equal and opposite channels cancel when added',
        'MONO always lowers the level of any sound',
        'FLIP R mutes one of the two sides',
      ],
      correctIdx: 0,
      reveal:
        'Ø flips every value of one channel: +1 meets −1 everywhere, and the sum is zero. In real life, a miswired cable or two mics on one source usually cancel only part of the sound. The correlation meter shows the problem before anyone hears it on a club\u2019s mono PA.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Folding two matching channels to MONO keeps the sound at full strength. The flip is what changes things here.',
        2: 'Both sides still sound with R flipped. Look at the two traces: R is turned over, not muted.',
      },
      wrongHint: 'Set FLIP R to FLIPPED Ø and set LISTEN to MONO (L+R), then watch the OUT side of the display go flat.',
    },
    {
      question: 'Polarity (Ø) and phase are often confused. What\u2019s the difference?',
      options: [
        'Ø flips the wave; a delay shifts its phase',
        'They are the same thing with two names',
        'Phase only matters above about 1 kHz',
      ],
      correctIdx: 0,
      reveal:
        'The Ø button multiplies by −1: every frequency flips at once, with no change in timing. A delay shifts the phase by a different amount at each frequency. The button fixes a polarity problem (a miswired cable, two mics facing each other); it cannot fix a timing problem, where one channel arrives late.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Try FLIP R and then DELAY R and watch the scope: they do not change the picture in the same way.',
        2: 'Phase matters across the whole range, lows included. Play PINK NOISE in mono and move DELAY R.',
      },
      wrongHint: 'Read the lab\u2019s intro again, then compare the two controls: FLIP R changes polarity, and DELAY R changes phase.',
    },
  ],
};
export const PhaseLabScreen = () => <FxLabScreen config={phaseConfig} />;

/** The Stereo Imaging caption's second half: what BASS-MONO really does (the
 *  engine high-passes the SIDE at the crossover: the SIDE below it goes, and
 *  the filter shifts the SIDE's timing a little above it, so the 440 Hz tone's
 *  L and R come out about 3 dB apart; only while a SIDE exists), then PAN (LissajousGraph takes no
 *  pan: it draws the width stage alone). Empty when both are at rest. */
function stereoCaptionExtras(v: Record<number, number>): string {
  const bass = !(v[P.bassMonoHz] > 0)
    ? ''
    : v[P.monoFold] > 0.5 || v[P.widthPct] === 0
      ? ' BASS-MONO changes nothing here: the SIDE is already gone.'
      : ` BASS-MONO ${v[P.bassMonoHz]} Hz: the SIDE is turned down below ${v[P.bassMonoHz]} Hz, and the lower the frequency, the more it is turned down. At frequencies above ${v[P.bassMonoHz]} Hz, the filter also shifts the timing of the SIDE slightly, so on the 440 Hz tone L and R come out about 3 dB apart. To hear BASS-MONO work, use PINK NOISE · STEREO on headphones; a phone speaker cannot play lows this deep.`;
  const pan = v[P.pan] !== 0 ? ' The goniometer above shows WIDTH only, not PAN; watch the display at the top for PAN.' : '';
  return bass + pan;
}

// ────────────────────────────────────────────────────── LAB 15 · Stereo ──
const stereoConfig: FxLabConfig = {
  labId: 'stereo',
  guide: stereoScreenGuide,
  accuracy: false,
  // Phase 2 (S3 silent path): the lab’s own line says what to watch with sound off.
  soundOffLine: 'Sound off? The two traces show what you would hear: widen, then turn MONO CHECK on and watch them merge.',
  fxId: FX.stereo,
  title: 'STEREO IMAGING LAB',
  subtitle: 'Width · M/S · Mono safety',
  intro:
    'WIDTH sets how loud the SIDE (what differs between left and right) is against the MID (what they share). A wider sound seems bigger, but ' +
    'in mono the SIDE disappears. The correlation meter shows how safe the sound is in mono.',
  // ST-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one name, MONO CHECK, on the
  // key, the caption, the tray and the readout (it was MONO-FOLD, FOLD and MONO CHECK).
  exploreCaption: 'Widen, then turn MONO CHECK on: what survives is what a mono listener gets.',
  sources: [SRC_PINK, srcSine(440)],
  // Engine 10 (next-build queue item 11): every source above is MONO (L = R),
  // so the side is zero and WIDTH changes nothing you can hear. A build that
  // can render the stereo spread offers genuinely two-channel sources — the
  // SAME stereo test signal the scope and the flow draw (R lags L by
  // STEREO_TEST_LR_RAD, correlation +0.45) — and keeps a mono one as the
  // "nothing to widen" comparison. Older builds keep the list above.
  stereoSources: [SRC_PINK_STEREO, SRC_SINE_STEREO, SRC_PINK_MONO],
  // See the note on the other shared-node configs: FX.stereo is shared with the
  // PHASE lab, so leaving POLARITY out let an INVERTED Ø from that lab follow
  // the student here, where it silently makes WIDTH act anti-phase.
  fixed: [
    { paramId: P.invertR, value: 0 },
    { paramId: P.delayRms, value: 0 },
  ],
  params: [
    {
      label: 'WIDTH', paramId: P.widthPct, lessonKey: 'width',
      choices: [
        { label: '0% MONO', value: 0 },
        { label: '50%', value: 50 },
        { label: '100%', value: 100 },
        { label: '200% OVER', value: 200 },
      ],
      initial: 100,
      // The teaching fader: mono → over-wide on one sweep, correlation live.
      // 100% is the stereo image as recorded — neither narrowed nor widened.
      // The other honest home in the set.
      fader: { min: 0, max: 200, snap: (v) => Math.round(v / 5) * 5, format: (v) => `${Math.round(v)}%`, home: 100 },
    },
    {
      label: 'PAN', paramId: P.pan, lessonKey: 'pan',
      // SH-76 (owner 2026-11-15: "build waves 1 thru 3", D62): a one-line meaning per tray choice.
      choices: [
        { label: 'L', value: -1, blurb: 'The right channel is muted and the left is lifted 3 dB.' },
        { label: 'CENTER', value: 0, blurb: 'Both channels stay as they are.' },
        { label: 'R', value: 1, blurb: 'The left channel is muted and the right is lifted 3 dB.' },
      ],
      initial: 0,
    },
    {
      label: 'BASS-MONO', short: 'BASS', paramId: P.bassMonoHz, lessonKey: 'bass_mono',
      choices: [
        { label: 'OFF', value: 0, blurb: 'The lows keep their width.' },
        { label: '120 Hz', value: 120, blurb: 'Below about 120 Hz the SIDE is filtered out, so the lows go mono.' },
      ],
      initial: 0,
    },
    {
      // ST-01 + ST-04 (owner 2026-11-15, D62): the phone-speaker reason sits on the
      // control itself, as the ON choice's one-line meaning.
      label: 'MONO CHECK', paramId: P.monoFold, lessonKey: 'mono_fold',
      choices: [
        { label: 'OFF', value: 0, blurb: 'You hear the stereo mix: left and right stay apart.' },
        { label: 'ON', value: 1, blurb: 'Left and right are added into one, the way a phone speaker plays your mix.' },
      ],
      initial: 0,
    },
  ],
  bezel: [
    { k: 'WIDTH', paramId: P.widthPct, caption: 'how wide' },
    { k: 'PAN', paramId: P.pan, caption: 'left ↔ right' },
    { k: 'BASS', paramId: P.bassMonoHz, caption: 'mono below' },
    { k: 'MONO CHECK', kNarrow: 'MONO', paramId: P.monoFold, caption: 'one speaker' },
  ],
  // SH-64 (owner 2026-11-15: "build waves 1 thru 3", D62): BASS-MONO filters the
  // SIDE below its crossover (Effects.hpp StereoEffect), so with MONO CHECK on
  // or WIDTH at 0% there is no SIDE left and it changes nothing: the key grays
  // with the reason (as the Equalizer's do). The value is kept.
  ignoredBy: (paramId, v) =>
    paramId === P.bassMonoHz && (v[P.monoFold] > 0.5 || v[P.widthPct] === 0)
      ? 'no SIDE is left (MONO CHECK on or WIDTH 0%), so there is nothing to make mono'
      : undefined,
  // The MONO comparison source draws as it sounds: L = R, a vertical line at
  // every width (engine 10). Every other source is the stereo test tone.
  Hero: (v, src) => (
    <LissajousGraph widthPct={v[P.widthPct]} invertR={false} delayRms={0} toneHz={440} inputLrRad={src?.monoCompare ? 0 : STEREO_TEST_LR_RAD} />
  ),
  anim: (v, src) => ({
    kind: 'stereo',
    flavor: 'width',
    widthPct: v[P.widthPct],
    pan: v[P.pan],
    invertR: false,
    delayRms: 0,
    monoFold: v[P.monoFold] > 0.5,
    // A source with no stereo spread is the same in L and R, and is drawn so
    // (PINK NOISE · MONO; on a build before engine 10, every source).
    monoIn: src?.monoCompare === true || !(src?.gen?.stereoSpreadRad),
    srcIsNoise: isNoiseSrc(src),
    bassMonoHz: v[P.bassMonoHz],
  }),
  heroBadge: 'GONIOMETER + CORRELATION — 440 Hz STEREO TEST TONE (model)',
  // Phase 3 (owner's decision 3): plain sentences instead of all-caps badges.
  modelNote: 'This model of the stereo image is drawn from the math that makes the sound, not from a meter.',
  curveNote: 'The scope and CORRELATION are worked out from a 440 Hz stereo test tone, not measured.',
  // Owner 2026-10-24: with PINK · MONO selected these hold only for the stereo
  // sources, so they are hidden (badge, the >100% caption, both checks' hints:
  // under MONO the goniometer stays a vertical line at every width).
  monoCompareHides: { badge: true, caption: (v) => v[P.monoFold] <= 0.5 && v[P.widthPct] > 100, wrongHintChecks: [0, 1] },
  heroCaption: (v) =>
    (v[P.monoFold] > 0.5
      ? 'MONO CHECK: L and R are added, so the SIDE cancels and only the MID is heard. The goniometer above still draws the signal before the fold.'
      : v[P.widthPct] > 100
        ? 'Past 100% the SIDE is boosted above its natural balance with the MID. It sounds huge on headphones, but all of the SIDE disappears in mono. Watch the correlation.'
        : v[P.widthPct] === 0
          ? 'Width 0 = pure MID: a vertical line, perfectly mono-safe.'
          : 'More WIDTH sounds bigger, but more of the sound is lost in mono.') + stereoCaptionExtras(v),
  checks: [
    {
      question: 'The correlation meter is pinned near −1. What happens on a mono system?',
      options: [
        'Nothing: mono ignores correlation',
        'Left and right cancel, almost to silence',
        'The mix gets louder in mono',
      ],
      correctIdx: 1,
      reveal:
        'Near −1, the right channel does almost the opposite of the left. Summed to mono (phone speaker, club PA, broadcast), the two cancel. A mix that sounds impressively wide on headphones can be almost empty in mono, and the meter warns you early.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        0: 'Mono adds L and R together, so how the two relate is exactly what decides the result.',
        2: 'Opposite channels do not get louder when they are added together. Watch the OUT traces with MONO CHECK on.',
      },
      wrongHint: 'Push WIDTH to 200%: the needle crosses zero to −0.20. The further it travels toward −1, the more of the mix cancels in mono.',
    },
    {
      question: 'What does a stereo widener actually manipulate?',
      options: [
        'The balance of MID and SIDE',
        'The left channel\u2019s volume',
        'The amount of reverb',
      ],
      correctIdx: 0,
      reveal:
        'Width is the ratio of SIDE (what differs between L and R) to MID (what they share). More SIDE sounds wider, but it is less safe in mono. Every stereo widener makes that trade.',
      // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
      why: {
        1: 'Turning one side up only pans the image; a widener changes both sides together.',
        2: 'Reverb adds space, but it is a separate effect: WIDTH here adds no reverb at all.',
      },
      wrongHint: 'Watch the goniometer’s vertical line open out sideways as WIDTH rises.',
    },
  ],
};
export const StereoLabScreen = () => <FxLabScreen config={stereoConfig} />;
