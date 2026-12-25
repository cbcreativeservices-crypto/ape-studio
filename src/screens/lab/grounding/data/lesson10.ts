/**
 * Grounding & Electrical Fundamentals — Lesson 10: recognizing hum, buzz and
 * interference (spec §13). Pure data, no React.
 *
 * Listen + spectrum simulator. Every state's caption is also its WRITTEN
 * SYMPTOM and names its spectrum peaks for both regions (60/120 Hz with
 * 50/100 Hz beside it), so the lesson never needs sound. Sounds are made in
 * the app (D11), start only on a tap of LISTEN, are off by default and never
 * autoplay. No walk step needs sound: the A / B step (`listen_b`) is read on
 * the spectrum, and its done rule (A, then B) lives in pages/groundingGuides.ts.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_10: LessonDef = {
  id: 'l10_hum_buzz',
  num: 10,
  title: 'Recognizing hum, buzz and interference',
  purpose:
    'Different noises point to different causes, but a sound or a peak is a clue, never a diagnosis. This lesson pairs each sound with its picture, and every sound also has a written description.',
  points: [
    'Power-line hum sits at 60 Hz in 120 V / 60 Hz regions (50 Hz in 230 V / 50 Hz regions). Ripple is leftover hum from a power supply that turns AC into DC. It often sits at twice the power-line frequency: 120 Hz (100 Hz).',
    'Buzz is hum plus many harmonics (copies of the hum at 2, 3, 4 and more times its frequency), so it sounds edgier. Whine from switching power supplies or digital circuits is a higher, thinner sound at one narrow frequency. Crackle comes and goes. Radio interference often arrives as bursts or chatter. Hiss is spread across all frequencies.',
    'A 60 Hz peak is evidence, not proof of a ground loop. A 120 Hz peak is not proof of a bad part. Hiss can come from gain settings or the gear’s own noise, and crackle can come from a connector.',
    'Steady noise stays when the music (the program) stops. A sound that starts and stops exactly with the music usually comes from the music itself or from how it is being processed, not from the power.',
    'A transformer can hum in the room by vibrating. That sound is acoustic: it comes from the device itself, not from the speakers. To tell it apart from hum in the signal, mute the system: the sound from the device stays.',
  ],
  figure: {
    caption:
      'A waveform view above a spectrum view. The spectrum’s frequency axis is marked at 50, 60, 100 and 120 Hz, and the region key sets which pair is lit. Peaks are labeled in text. The sounds are made in the app. They are typical examples, not recordings of real faults.',
    key: [
      'Waveform (time)',
      'Spectrum (frequency)',
      'Region key — 60 Hz / 50 Hz',
      'Power-line peak — 60 Hz (50 Hz)',
      'Ripple peak — 120 Hz (100 Hz)',
      'Harmonic peaks',
      'Broadband (no single peak)',
      'Marker: one steady high frequency',
      'A — clean / B — noisy',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l10_identify',
    intro:
      'Pick a sound to see its waveform and spectrum. Sound is optional: tap LISTEN to play it, and the written symptom under each one gives the same information. Nothing plays by itself. A spectrum shows evidence, never a diagnosis.',
    states: [
      {
        id: 'clean',
        label: 'Clean program',
        caption:
          'Symptom: music only. When the music stops, the line goes quiet. Spectrum: no peak at 60 or 120 Hz (50 or 100 Hz). The music’s own notes sit at 440 Hz and above.',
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
          'Symptom: a steady low tone, an octave above power-line hum. Spectrum: main peak at 120 Hz (100 Hz), twice the power-line frequency. It often points toward a power supply, but it is a clue, not proof of a bad part.',
      },
      {
        id: 'buzz',
        label: 'Buzz',
        caption:
          'Symptom: a rough, edgy, steady sound. Spectrum: a peak at 60 Hz (50 Hz) plus a long row of harmonic peaks at 120, 180, 240 Hz and up (100, 150, 200 Hz and up).',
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
          'Symptom: random pops and crackles that come and go, often when a cable or connector moves. Spectrum: the pops add no peak of their own; they raise the level a little across the whole range. The peaks at 440 Hz and above are the music.',
      },
      {
        id: 'rf',
        label: 'Radio interference',
        caption:
          'Symptom: chatter, bursts or a buzzing pattern that follows a nearby transmitter or phone. Spectrum: peaks at the burst rate and its multiples, not lined up with 60 or 120 Hz (50 or 100 Hz). This is the sound the radio bursts leave in the audio, not the radio signal itself.',
      },
      {
        id: 'hiss',
        label: 'Broadband hiss',
        caption:
          'Symptom: a steady “shhh” like rushing air that gets louder when gain is turned up. Spectrum: the hiss adds no peak of its own; it raises the level across the whole range. The peaks at 440 Hz and above are the music.',
      },
      {
        id: 'transformer_acoustic',
        label: 'Transformer hum in the room',
        caption:
          'Symptom: a hum heard from the device itself, not from the speakers, that stays when the system is muted. Spectrum (room mic): mostly 120 Hz (100 Hz) with harmonics, because the transformer’s metal core vibrates twice per AC power cycle. Electrical hum, by contrast, comes out of the speakers. Where you hear it is the real clue.',
      },
    ],
    controls: [
      { id: 'sound', label: 'SOUND', note: 'Tap to pick one of the nine sounds. On B, each sound shows its written symptom and peak list.' },
      { id: 'region', label: 'REGION', range: '60 Hz · 50 Hz', note: 'Tap to pick 60 Hz (US) or 50 Hz. The matching pair of marks lights up.' },
      { id: 'ab', label: 'A / B', note: 'Tap to switch. A is the clean program, and B adds the chosen noise.' },
      { id: 'listen', label: 'LISTEN', note: 'Tap to play, tap again to stop. Nothing plays until you tap LISTEN.' },
    ],
  },
  checks: [
    {
      id: 'l10_q1',
      prompt: 'The spectrum shows a clear peak at 60 Hz. What does it tell you?',
      choices: [
        {
          id: 'a_loop',
          text: 'Proof of a ground loop between two pieces of grounded equipment in the system',
          why: 'Many things make 60 Hz (50 Hz) noise: a loop, magnetic pickup from a transformer or power cable, or a faulty unit. A peak is evidence, not proof.',
        },
        {
          id: 'b_clue',
          text: 'A power-related clue, so check for hazards first, then test one variable at a time',
          why: 'Right. Treat the peak as a clue, and start with the hazard check every time.',
        },
        {
          id: 'c_supply',
          text: 'Proof that a power supply in the system has failed and needs replacing',
          why: 'A power supply is more often linked to 120 Hz (100 Hz), and even that is a clue, not proof of a bad part.',
        },
      ],
      correctId: 'b_clue',
    },
    {
      id: 'l10_q2',
      prompt: 'A steady “shhh” gets louder every time the preamp gain goes up. What is the most likely cause to check first?',
      choices: [
        {
          id: 'a_gain',
          text: 'How the gain is set, or the gear’s own background noise (its noise floor)',
          why: 'Right. Broadband hiss that follows the gain usually comes from how the gain is set along the chain, or from the gear’s own background noise.',
        },
        {
          id: 'b_loop',
          text: 'A ground loop at 60 Hz (50 Hz) that the higher gain makes easier to hear in the mix',
          why: 'A loop usually shows peaks at the power-line frequency and its harmonics. Hiss has no single peak.',
        },
        {
          id: 'c_radio',
          text: 'A radio transmitter nearby, picked up more strongly as the gain rises',
          why: 'Radio interference usually arrives as patterned bursts or chatter, not a smooth, steady hiss.',
        },
      ],
      correctId: 'a_gain',
    },
    {
      id: 'l10_q3',
      prompt: 'A hum comes from a power amplifier’s case itself, and it stays when the whole system is muted. What is it most likely?',
      choices: [
        {
          id: 'a_loop',
          text: 'A ground loop in the signal cables that feed the amplifier’s inputs',
          why: 'Hum from a ground loop comes out of the speakers. This one comes from the amplifier’s own case.',
        },
        {
          id: 'b_speaker',
          text: 'A damaged speaker cone buzzing at the frequency of the hum',
          why: 'The sound comes from the amplifier’s case, and muting does not change it, so the speaker is not the source.',
        },
        {
          id: 'c_acoustic',
          text: 'Its transformer vibrating, which is acoustic hum, not a signal problem',
          why: 'Right. If it gets unusually loud or hot, or gives off a smell, stop using it and report it for qualified service.',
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
        'A phone speaker is not a calibrated sound level meter, and low tones like 50 or 60 Hz can be hard to hear on small speakers. The spectrum and the written symptom give the same information as the sound.',
      ],
    },
  ],
  tour: [
    {
      id: 't_display',
      anchor: ['ge.10.waveform', 'ge.10.spectrum'],
      says: 'The waveform shows the sound over time. The spectrum shows how strong the sound is at each frequency, with marks at 50, 60, 100 and 120 Hz (hertz).',
    },
    {
      id: 't_key',
      anchor: 'ge.10.key',
      says: 'The key names the waveform, the spectrum, the region key and each kind of peak.',
    },
    {
      id: 't_sound',
      anchor: ['ge.10.sound', 'ge.10.region'],
      says: 'SOUND holds nine sounds. REGION lights the pair of marks for 60 Hz power (US) or for 50 Hz power.',
    },
    {
      id: 't_listen',
      anchor: ['ge.10.ab', 'ge.10.listen'],
      says: 'A / B switches between A, the clean program (music) alone, and B, the same program with the chosen noise added. Tap LISTEN to play it. Nothing plays on its own.',
    },
    {
      id: 't_symptom',
      anchor: 'ge.10.symptom',
      says: 'The written symptom gives the same information as listening, so sound is never needed. A spectrum is evidence. It is not a diagnosis.',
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
      do: 'Tap SOUND and pick “Power-line hum”.',
      notice: 'The tallest peak is at 60 Hz, with a much smaller one at 120 Hz: power-line hum is a low, smooth, steady tone.',
      why: 'Power-line hum sits at the frequency of the AC (alternating current) power itself: 60 Hz on US power.',
      target: { control: 'sound', value: 'mains_hum' },
    },
    {
      id: 'region_50',
      anchor: ['ge.10.region', 'ge.10.spectrum'],
      do: 'Tap REGION and pick “50 Hz”.',
      notice: 'The tallest peak moves from 60 Hz to 50 Hz, and the lit pair of marks moves to 50 and 100 Hz.',
      why: 'The power-line frequency depends on the country: 60 Hz in the US, 50 Hz in many other regions.',
      target: { control: 'region', value: '50' },
    },
    {
      id: 'listen_b',
      anchor: ['ge.10.ab', 'ge.10.listen'],
      do: 'Tap A / B and pick “A · clean”. Then pick “B · noisy”.',
      notice: 'On A the peak at 50 Hz is gone: only the music is left. On B the peak is back: B is the same music with the hum added.',
      why: 'Switching between A and B separates the noise from the music.',
    },
    {
      id: 'pick_buzz',
      anchor: ['ge.10.sound', 'ge.10.spectrum'],
      do: 'Tap SOUND and pick “Buzz”.',
      notice: 'A long row of peaks joins the power-line peak, at 2, 3, 4 and more times its frequency: buzz is a rough, edgy sound.',
      why: 'Those extra peaks are harmonics. Harmonics are what make buzz sound rougher than hum.',
      target: { control: 'sound', value: 'buzz' },
    },
    {
      id: 'compare_ripple',
      anchor: ['ge.10.sound', 'ge.10.listen'],
      do: 'Tap SOUND and pick “Ripple”.',
      notice: 'The main peak sits at twice the power-line frequency: 100 Hz while REGION is 50 Hz. Ripple sounds one octave higher than power-line hum.',
      why: 'Twice the frequency is one octave up. Ripple often points toward a power supply. It is a clue, not proof of a bad part.',
      target: { control: 'sound', value: 'ripple' },
    },
    {
      id: 'pick_room_hum',
      anchor: ['ge.10.sound', 'ge.10.symptom'],
      do: 'Tap SOUND and pick “Transformer hum in the room”.',
      notice: 'The written symptom says this hum comes from the device itself, not from the speakers, and stays when the system is muted.',
      why: 'Where a hum is heard is a stronger clue than its peaks. A hum that comes from the device itself is not in the signal.',
      target: { control: 'sound', value: 'transformer_acoustic' },
    },
  ],
};
