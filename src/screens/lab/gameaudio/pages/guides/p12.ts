/**
 * Screen guide — page 12, "Walls, doors and rooms". Pure data (the guide
 * test loads it under node). Voice: to the student, about THIS screen.
 */
import type { ScreenGuide } from '../../../../../features/lab/screenGuide/types.ts';

export const G12: ScreenGuide = {
  intro: {
    learning: 'What a wall and a door do to a game sound. A blocked path, sound through a wall, reflections and reverb are separate ideas.',
    start: 'Open ROOM and switch GENERATOR 1 on. From the courtyard, press OPEN DOOR, then press the key again, and watch GEN 1 change from MUFFLED to CLEAR and back. Then drag WALK into the workshop and compare REVERB with DRY.',
  },
  seeing: [
    'You look down on the wall, with its door, between the courtyard and the workshop.',
    'The strip under the picture draws the door’s treatment as a curve: a drop of 9 dB, and a low-pass bend above 900 Hz. Beside it is the room’s reverb tail.',
    'DOOR shows OPEN or CLOSED. GEN 1 shows MUFFLED behind the closed door, CLEAR when nothing is in the way, OFF when stopped, and VIRTUAL past its maximum distance.',
  ],
  control: [
    'WALK moves you along the stone path and through the doorway. With the door closed you stop at the wall. The two STEP keys under the slider move you one step, with a footstep.',
    'OPEN DOOR opens the door; the key then shows CLOSE DOOR.',
    'ROOM holds GENERATOR 1, which starts and stops the generator, and the choice between REVERB and DRY for sounds made in the workshop. A note under them says how much sound goes to the reverb now.',
    'On the WALK key, YARD (the courtyard) or SHOP (the workshop) tells you which side of the wall you are on.',
  ],
  changes: [
    'With the closed door between you and the generator, the scene turns it down by 9 dB, and a low-pass filter at about 900 Hz turns down its high frequencies. Opening the door removes both.',
    'REVERB also sends sounds made in the workshop to a reverb, more when you stand inside. DRY removes that, and the log prints a MIX line that begins SETTING.',
  ],
  teaches: [
    'A blocked direct path, sound through a wall, reflections, reverberation and bending through a doorway are five different things.',
    'Tools often call a blocked direct path “obstruction”, and sound through a wall “occlusion”. This door is an occlusion treatment.',
    'A level change and a filter are a designer’s treatment. This scene does not test the line of sight between you and the source. A real game often does.',
  ],
  tryThis: [
    'Stand in the courtyard with the generator running. Close and open the door a few times. Listen for two changes, or read them on the card: the level, and how much treble the sound has.',
    'Open the door, drag WALK into the workshop and press a STEP key. Then choose DRY in ROOM and step again: the short, quiet tail of room sound is gone.',
    'Drag WALK to the far west end of the path. GEN 1 reads VIRTUAL: you are past the generator’s maximum distance, as on the Emitters and distance page.',
  ],
};
