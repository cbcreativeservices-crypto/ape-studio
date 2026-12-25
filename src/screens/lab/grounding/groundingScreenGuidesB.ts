/**
 * Grounding & Electrical Fundamentals — "explain this screen" content for
 * page group B (Lessons 7, 8, 10; Screen Guide standard, owner 2026-10-31;
 * intro card D52, 2026-11-08). One guide per BUILT page, keyed by LessonId.
 * Kept apart from groundingScreenGuides.ts (the pilot's, Lesson 1) so each
 * page group's builder owns one file.
 *
 * Every line was written against the page's own code (pages/Lesson07Page,
 * Lesson08Page, Lesson10Page and their art/ scenes) and data
 * (data/lesson07, lesson08, lesson10): the names are the on-screen names
 * (dock labels, option labels, readout keys and values, drawing words), and
 * every TRY THIS value is what the model or engine gives and the readouts
 * print. test/screenGuide_groundingB_20261129.test.ts pins the shape, the
 * budgets, the names and the values.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no current-through-a-person numbers.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { LessonId } from './labTypes';

export const GROUNDING_SCREEN_GUIDES_B: Partial<Record<LessonId, ScreenGuide>> = {
  // ── Lesson 7 · Shields, chassis, signal isolation and phantom power ──────
  l07_shields_phantom: {
    intro: {
      learning: 'How a cable shield connects at pin 1, why a one-end shield is an exception, how a transformer isolates a signal, and how phantom power reaches a mic.',
      start: 'Tap SETUP and pick A, the standard: the shield joins pin 1 at both ends. Then pick B and C, and tap PHANTOM to follow the power path.',
    },
    seeing: [
      'Two devices, each a metal case (its chassis) with a power cord and PE, joined by the signal pair (pins 2 and 3) and the shield (pin 1), each its own line.',
      'At the top, each XLR is seen from its MATING FACE. The ring around the pins is the shell, a separate part from pin 1.',
      'The KEY names every part. The SHIELD, PIN 1, PHANTOM and PE readouts describe the setup in words.',
    ],
    control: [
      'SETUP: A (standard, the shield on pin 1 at both ends), B (the one-end exception) or C (transformer-isolated).',
      'PHANTOM: Phantom · Mic powered, Phantom · Pin 1 open, or Phantom · Through a transformer.',
      'SETUP and PHANTOM each open their choices; pick one and the drawing, the readouts and WHAT THE DISPLAY SHOWS change together.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'A to B: the shield stops short of the input device and its open end is drawn. Pin 1 still goes to each chassis.',
      'C: the pair passes from the PRIMARY to the SECONDARY with no wire joining the two sides; PE stays on both cords.',
      'Pin 1 open: phantom has no DC return, so PHANTOM reads NO POWER.',
    ],
    teaches: [
      'The standard is a continuous shield on pin 1 at both ends, and pin 1 is not the connector shell.',
      'A one-end shield is a labeled exception, never a routine fix. Isolation happens in the signal path, with PE kept on every device.',
      'Phantom needs pins 2 and 3 for the feed and pin 1 for the return; an ordinary transformer blocks it.',
    ],
    tryThis: [
      'Tap SETUP and pick A, then B: SHIELD changes from BOTH ENDS to ONE END, and the open end is drawn.',
      'Tap PHANTOM and pick Phantom · Pin 1 open: PIN 1 reads OPEN and PHANTOM reads NO POWER.',
      'Pick Phantom · Through a transformer: +48 V shows on the mixer side only, and PHANTOM reads NO POWER.',
    ],
  },

  // ── Lesson 8 · Ground loops and signal isolation ─────────────────────────
  l08_ground_loops: {
    intro: {
      learning: 'What a ground loop is, why a loop alone proves neither noise nor a hazard, and how a signal isolator breaks a loop while protective earth stays connected.',
      start: 'Tap SCENARIO and pick Healthy balanced system: the loop arrows are drawn, yet MODELED NOISE reads NEGLIGIBLE. Then pick Susceptible system.',
    },
    seeing: [
      'A mixer and a powered speaker, each on its own power cord with PE, joined by a balanced cable: SIGNAL PAIR and SHIELD are separate lines.',
      'BUILDING PE joins the two outlets, drawn as one simplified path. With SHOW PATHS on, arrows trace each complete loop.',
      'MODELED NOISE (top left) comes from a simple model, not from a measurement. The KEY names every part.',
    ],
    control: [
      'SCENARIO: Healthy balanced system, Susceptible system, Purpose-built line-level isolator, Second signal path, or Radio interference.',
      'SHOW PATHS: turns the loop arrows on or off.',
      'No control here takes away protective earth: PE reads INTACT in every scenario.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'Healthy to Susceptible: pin 1 now runs into the speaker’s AUDIO CIRCUIT instead of straight to the chassis, so shield current gets in and the meter rises to AUDIBLE HUM.',
      'The isolator breaks the shield path in the cable (LOOP BROKEN HERE), and both PE lines stay.',
      'A second path or a radio brings noise back: SOME HUM REMAINS or RADIO BUZZ.',
    ],
    teaches: [
      'A loop on its own is not a fault, and a quiet system is not proof that it is free of hazards.',
      'Noise is fixed in the signal path, with a purpose-built isolator matched to the signal and protective earth intact.',
      'Every extra cable between devices can add a path, and radio pickup needs a different fix.',
    ],
    tryThis: [
      'Pick Healthy balanced system: LOOP PATHS reads 1, yet NOISE · MODEL reads NEGLIGIBLE. Now pick Susceptible system: it reads AUDIBLE.',
      'Pick Purpose-built line-level isolator: LOOP PATHS reads NONE, and PE still reads INTACT.',
      'Pick Second signal path: the arrows trace the USB loop, and the meter reads SOME HUM REMAINS.',
    ],
  },

  // ── Lesson 10 · Recognizing hum, buzz and interference ───────────────────
  l10_hum_buzz: {
    intro: {
      learning: 'How power-line hum, ripple, buzz, whine, crackle, radio interference and hiss look on a waveform and a spectrum, and why a peak is evidence, not a diagnosis.',
      start: 'Tap SOUND and pick Power-line hum: one tall peak at 60 Hz. Then tap REGION and pick 50 Hz: the lit pair of marks moves to 50 and 100 Hz.',
    },
    seeing: [
      'WAVEFORM: the first 100 ms of the sound, drawn on a true time scale. Below it, the spectrum: 0–300 Hz (LINEAR, an even scale) with 50, 60, 100 and 120 Hz marked, and 20 Hz–20 kHz (LOG, a stretched scale where every octave takes the same width).',
      'Peaks are labeled in text. The KEY names every mark. The SHOWING, MAIN PEAK and REGION readouts describe the display in words.',
    ],
    control: [
      'SOUND: the nine sounds, from Clean program to Transformer hum in the room.',
      'REGION: 60 Hz (US) or 50 Hz, which lights the matching pair of marks. A / B: A is the clean program, B adds the chosen noise.',
      'LISTEN: tap to play the chosen sound, tap again to stop. The written symptom and the spectrum give the same information as the sound.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'Power-line hum: one main peak at 60 Hz (50 Hz in the 50 Hz region). Ripple: the main peak moves to 120 Hz (100 Hz in the 50 Hz region), an octave up.',
      'Buzz: a long row of harmonics every 60 Hz (50 Hz in the 50 Hz region). Hiss and crackle: no single peak.',
      'Whine sits near 4.7 kHz; radio interference near 217 Hz and its multiples.',
    ],
    teaches: [
      'Different noises point to different causes, but a peak is a clue to test, not proof.',
      'Noise is still there when the music stops. A hum that comes from the device itself, not the speakers, is acoustic: something in the device is vibrating.',
    ],
    tryThis: [
      'Pick Power-line hum: MAIN PEAK reads 60 Hz. Tap REGION and pick 50 Hz: it reads 50 Hz, and the marks at 50 and 100 Hz light up.',
      'Pick Ripple: MAIN PEAK reads 100 Hz in the 50 Hz region and 120 Hz in the 60 Hz region.',
      'Tap A / B and pick A · clean: the noise peaks are gone, and the PEAK LIST says no noise is added.',
    ],
  },
};
