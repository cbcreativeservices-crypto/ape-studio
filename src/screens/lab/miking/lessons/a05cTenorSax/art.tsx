/**
 * A05c TENOR SAXOPHONE — the look, drawn only from the shared saxophone
 * family: the tenor and its player, standing or seated, the face-on figure
 * for ORIENT, and the family's HOW IT SOUNDS and WHERE IT SITS pages with the
 * tenor's words.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { makeSaxLessonArt } from '../shared/sax/saxLessonArt';
import { A05C_PLAN } from './plan.ts';
import { saxBefore, saxHearing } from '../shared/sax/saxWords.ts';
import { TENOR_SAX } from './geometry.ts';

export const A05C_ART: LessonArt = makeSaxLessonArt(TENOR_SAX, {
  figureA11y: 'A tenor saxophone seen face-on, upright: the black mouthpiece with its reed and ligature at the top left, the neck with its gentle rise and the octave key, the long brass body with its key cups, rods and pearl touches, the bow at the bottom, and the bell curving up beside the body on the right.',
  sound: {
    breathNote: 9,
    subject: 'A tenor saxophone face-on',
    bellNote: 'The tenor’s bell curves up beside the body. Its bell starts to act like a megaphone above about 1.8 kHz, so the high harmonics come out of it strongly — part of a close bell mic’s bite.',
    registerNote: 'The drawing shows a simplified cone. A real saxophone has two octave vents — the neck’s and the body’s — that the octave key switches between; each one sits close to a still point of the notes it serves.',
    silentNote: 'This lab never plays a sound and draws no frequency curve for the tenor: how a real tenor sounds depends on the horn, the mouthpiece, the reed and the player. The pictures show where the sound comes from and where it leaves.',
    reveal: 'Most of a note leaves at the first open hole — the open hole nearest the mouthpiece — and the open holes just past it. The high harmonics travel on to holes farther down and to the bell, which also carries the lowest notes.',
  },
  setting: {
    ...A05C_PLAN,
    nearA11y: 'A tenor player from above, the horn hanging to their right, the bell’s swing hatched around it; a music stand in front, an alto player on one side and a baritone on the other, the drum kit behind.',
    wideA11y: { stage: 'The player on a stage, from above: the player’s wedge in front, another wedge to the side, the audience below.', studio: 'The player in a studio room, from above, with a main pair on a tall stand in front of the section; beside each player a headphone mixer on its stand, each wired back to the control room at the room’s edge.' },
    nearLanding: 'Tap anything around the player — or step through ITEM — to see what it means for a tenor mic. There is nothing to answer yet.',
    nearIdle: 'The tenor hangs on its strap to the player’s right, lower than an alto; the bell swings as they move, and the hands never leave the keys. The other saxes and the drums are neighbors a tenor mic will hear.',
    stageIdle: 'Two floor monitors: the player’s own wedge in front, and another player’s to the side. Monitors, the PA and a loud band all reach a tenor mic.',
    studioIdle: 'No monitors on the floor: each player hears the band on headphones, from a personal mixer beside them. The room is part of the picture now, and so is a main pair when the tenor plays in a section.',
    before: saxBefore('tenor'),
    hearing: saxHearing,
  },
});
