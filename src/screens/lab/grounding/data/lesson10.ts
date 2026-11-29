/**
 * Grounding & Electrical Fundamentals — Lesson 10: recognizing hum, buzz and
 * interference (spec §13). Pure data, no React.
 *
 * Listen + spectrum simulator. Every state's caption is also its WRITTEN
 * SYMPTOM and names its spectrum peaks for both regions (60/120 Hz with
 * 50/100 Hz beside it), so the lesson never needs sound. Sounds are made in
 * the app (D11), hold-to-enable, muted by default, never autoplay. Walk steps
 * whose notice can only be heard carry needsSound.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_10: LessonDef = {
  id: 'l10_hum_buzz',
  num: 10,
  title: 'Recognizing hum, buzz and interference',
  purpose:
    'Different noises point to different causes, but a sound or a peak is a clue, never a diagnosis. This lesson trains your ears and eyes together, and every sound also has a written description.',
  points: [
    'Power-line hum sits at 60 Hz in 120 V / 60 Hz regions (50 Hz in 230 V / 50 Hz regions). Ripple from power-supply rectification often sits at twice that: 120 Hz (100 Hz).',
    'Buzz is hum with many harmonics, so it sounds edgier. Switching and digital whine is higher and narrower. Crackle comes and goes. Radio interference often arrives as bursts or chatter. Hiss is spread across all frequencies.',
    'A 60 Hz peak is evidence, not proof of a ground loop. A 120 Hz peak is not proof of a bad part. Hiss can come from gain settings or the gear\'s own noise, and crackle can come from a connector.',
    'Noise stays when the music stops. Sound that comes and goes with the program is part of the program.',
    'A transformer can hum in the room by vibrating. That sound is acoustic and does not come from the speakers, so muting the system tells the two apart.',
  ],
  figure: {
    caption:
      'A waveform view above a spectrum view. The spectrum\'s frequency axis is marked at 50, 60, 100 and 120 Hz, and the region key sets which pair is lit. Peaks are labeled in text. The sounds are made in the app: representative signatures, not recordings of real faults.',
    key: [
      'Waveform (time)',
      'Spectrum (frequency)',
      'Region key — 60 Hz / 50 Hz',
      'Power-line peak — 60 Hz (50 Hz)',
      'Ripple peak — 120 Hz (100 Hz)',
      'Harmonic peaks',
      'Broadband (no single peak)',
      'A — clean / B — noisy',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l10_identify',
    intro:
      'Pick a sound to see its waveform and spectrum. Sound is optional: hold LISTEN to play it, and the written symptom under each one gives the same information. Nothing plays by itself. A spectrum shows evidence, never a diagnosis.',
    states: [
      {
        id: 'clean',
        label: 'Clean program',
        caption:
          'Symptom: music only. When the music stops, the line goes quiet. Spectrum: no steady peak at 60 or 120 Hz (50 or 100 Hz) once the program stops.',
      },
      {
        id: 'mains_hum',
        label: 'Power-line hum',
        caption:
          'Symptom: a low, smooth, steady tone that stays the same whether the music plays or not. Spectrum: one main peak at 60 Hz (50 Hz), with small or no harmonics.',
      },
      {
        id: 'ripple',
        label: 'Ripple',
        caption:
          'Symptom: a steady low tone, an octave above power-line hum. Spectrum: main peak at 120 Hz (100 Hz), twice the power-line frequency. It often points toward a power supply, as a clue, not proof of a bad part.',
      },
      {
        id: 'buzz',
        label: 'Buzz',
        caption:
          'Symptom: a rough, edgy, steady tone. Spectrum: a peak at 60 Hz (50 Hz) plus a long row of harmonic peaks at 120, 180, 240 Hz and up (100, 150, 200 Hz and up).',
      },
      {
        id: 'whine',
        label: 'Switching or digital whine',
        caption:
          'Symptom: a thin, high tone that may change with screen activity, charging or data. Spectrum: narrow peaks in the kilohertz range, not at 60 or 120 Hz (50 or 100 Hz), and they may drift.',
      },
      {
        id: 'crackle',
        label: 'Intermittent crackle',
        caption:
          'Symptom: random pops and crackles that come and go, often when a cable or connector moves. Spectrum: brief wide bursts that fill the display, then fall back.',
      },
      {
        id: 'rf',
        label: 'Radio interference',
        caption:
          'Symptom: chatter, bursts or a buzzing pattern that follows a nearby transmitter or phone. Spectrum: peaks at the burst rate and its multiples, not lined up with 60 or 120 Hz (50 or 100 Hz). This is the audio artifact, not the radio signal itself.',
      },
      {
        id: 'hiss',
        label: 'Broadband hiss',
        caption:
          'Symptom: a steady "shhh" like rushing air that gets louder when gain is turned up. Spectrum: no single peak; energy spread across the whole range.',
      },
      {
        id: 'transformer_acoustic',
        label: 'Transformer hum in the room',
        caption:
          'Symptom: a hum heard from the device itself, not from the speakers, that stays when the system is muted. Spectrum (room mic): mostly 120 Hz (100 Hz) with harmonics, because the core vibrates twice per AC power cycle. Electrical hum, by contrast, comes out of the speakers and stops when you mute. Where you hear it is the real clue.',
      },
    ],
    controls: [
      { id: 'sound', label: 'SOUND', note: 'Tap keys, one per sound. Each shows its written symptom and peak list.' },
      { id: 'region', label: 'REGION', range: '60 Hz · 50 Hz', note: 'Tap key: 60 Hz (US) or 50 Hz. Lights the matching peak pair.' },
      { id: 'ab', label: 'A / B', note: 'Tap key: A is the clean program, B adds the chosen noise.' },
      { id: 'listen', label: 'LISTEN', note: 'Hold to play. Muted by default and never plays on its own.' },
    ],
  },
  checks: [
    {
      id: 'l10_q1',
      prompt: 'The spectrum shows a clear peak at 60 Hz. What does it tell you?',
      choices: [
        {
          id: 'a_loop',
          text: 'Proof of a ground loop',
          why: 'Many things make 60 Hz (50 Hz) noise: a loop, magnetic pickup from a transformer or power cable, or a faulty unit. A peak is evidence, not proof.',
        },
        {
          id: 'b_clue',
          text: 'A clue that the noise is power-related: check for hazards first, then test one variable at a time',
          why: 'Right. Treat the peak as a lead, and start with the hazard check every time.',
        },
        {
          id: 'c_supply',
          text: 'Proof that a power supply has failed',
          why: 'A power supply is more often linked to 120 Hz (100 Hz), and even that is a clue, not proof of a bad part.',
        },
      ],
      correctId: 'b_clue',
    },
    {
      id: 'l10_q2',
      prompt: 'A steady "shhh" gets louder every time the preamp gain goes up. What is the most likely first lead?',
      choices: [
        {
          id: 'a_gain',
          text: 'Gain structure or the gear\'s own noise floor, so review the gain settings first',
          why: 'Right. Broadband hiss that follows gain usually points to gain staging or inherent noise.',
        },
        {
          id: 'b_loop',
          text: 'A ground loop at 60 Hz (50 Hz)',
          why: 'A loop usually shows peaks at the power-line frequency and its harmonics. Hiss has no single peak.',
        },
        {
          id: 'c_radio',
          text: 'A radio transmitter nearby',
          why: 'Radio interference usually arrives as patterned bursts or chatter, not a smooth, steady hiss.',
        },
      ],
      correctId: 'a_gain',
    },
    {
      id: 'l10_q3',
      prompt: 'A hum comes from a power amplifier\'s case itself, and it stays when the whole system is muted. What is it most likely?',
      choices: [
        {
          id: 'a_loop',
          text: 'A ground loop in the signal cables',
          why: 'Electrical hum travels through the speakers and stops when the system is muted. This one does not.',
        },
        {
          id: 'b_speaker',
          text: 'A damaged speaker',
          why: 'The sound comes from the amplifier\'s case, and muting does not change it, so the speaker is not the source.',
        },
        {
          id: 'c_acoustic',
          text: 'Its transformer vibrating: acoustic hum, not a signal problem',
          why: 'Right. If it gets unusually loud, hot or smells, stop using it and report it for qualified service.',
        },
      ],
      correctId: 'c_acoustic',
    },
  ],
  checkUnit: 'l10_check',
  takeaway:
    'Name the noise by what you hear, see and read, then treat it as evidence to test, not a verdict.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Hum', 'Buzz', 'Hiss', 'Ripple', 'RF interference', 'Noise Floor'],
  details: [
    {
      title: 'Why 120 Hz (100 Hz)?',
      body: [
        'Many power supplies turn AC into DC by flipping each negative half of the cycle. That makes two bumps per cycle, so leftover ripple sits at twice the power-line frequency.',
        'A peak at 120 Hz (100 Hz) points toward the power side, but it is not proof that any particular part has failed.',
      ],
    },
    {
      title: 'About these sounds',
      body: [
        'Every sound here is made in the app from a fixed recipe and played at a gentle level with fades. They are representative examples, not recordings of real faults.',
        'A phone speaker is not a calibrated sound level meter, and low tones like 50 or 60 Hz can be hard to hear on small speakers. The spectrum and the written symptom carry the same information.',
      ],
    },
  ],
  tour: [
    {
      id: 't_display',
      anchor: ['ge.10.waveform', 'ge.10.spectrum'],
      says: 'The waveform on top shows the sound over time. The spectrum below shows it by frequency, marked at 50, 60, 100 and 120 Hz.',
    },
    {
      id: 't_key',
      anchor: 'ge.10.key',
      says: 'The key names the waveform, the spectrum, the region key and each kind of peak.',
    },
    {
      id: 't_sound',
      anchor: ['ge.10.sound', 'ge.10.region'],
      says: 'SOUND has one tap key per sound. REGION lights the 60 Hz (US) or 50 Hz peak pair.',
    },
    {
      id: 't_listen',
      anchor: ['ge.10.ab', 'ge.10.listen'],
      says: 'A / B switches between the clean program and the added noise. Hold LISTEN to play; nothing plays on its own.',
    },
    {
      id: 't_symptom',
      anchor: 'ge.10.symptom',
      says: 'The written symptom under each sound gives the same information as listening. A spectrum shows evidence, never a diagnosis.',
    },
    {
      id: 't_checks',
      anchor: 'ge.10.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['waveform', 'spectrum', 'key', 'sound', 'region', 'ab', 'listen', 'symptom'],
  walkthrough: [
    {
      id: 'pick_power_line_hum',
      anchor: ['ge.10.sound', 'ge.10.spectrum'],
      do: 'Tap "Power-line hum".',
      notice: 'The spectrum shows one tall peak at 60 Hz (50 Hz).',
      why: 'Power-line hum is a single low tone at the power-line frequency.',
      target: { control: 'sound', value: 'mains_hum' },
    },
    {
      id: 'region_50',
      anchor: ['ge.10.region', 'ge.10.spectrum'],
      do: 'Tap the 50 Hz region key.',
      notice: 'The lit peak pair moves to 50 and 100 Hz.',
      why: 'The power-line frequency depends on where you are.',
      target: { control: 'region', value: '50' },
    },
    {
      id: 'listen_b',
      anchor: ['ge.10.ab', 'ge.10.listen'],
      do: 'Tap B, then hold LISTEN.',
      notice: 'B adds a low, steady tone under the clean program.',
      why: 'Comparing A and B helps separate noise from program.',
      target: { control: 'listen', value: 'on' },
      needsSound: true,
    },
    {
      id: 'pick_buzz',
      anchor: ['ge.10.sound', 'ge.10.spectrum'],
      do: 'Tap "Buzz".',
      notice: 'A long row of harmonic peaks appears above the power-line peak.',
      why: 'Harmonics are what make buzz sound edgy.',
      target: { control: 'sound', value: 'buzz' },
    },
    {
      id: 'compare_ripple',
      anchor: ['ge.10.sound', 'ge.10.listen'],
      do: 'Tap "Ripple" and hold LISTEN, then do the same on "Power-line hum".',
      notice: 'Ripple sounds an octave higher than power-line hum.',
      why: 'Twice the frequency is one octave up.',
      target: { control: 'sound', value: 'ripple' },
      needsSound: true,
    },
    {
      id: 'pick_room_hum',
      anchor: ['ge.10.sound', 'ge.10.symptom'],
      do: 'Tap "Transformer hum in the room".',
      notice: 'The written symptom says it stays when the system is muted.',
      why: 'Where you hear a hum is a stronger clue than its peaks.',
      target: { control: 'sound', value: 'transformer_acoustic' },
    },
  ],
};
