/**
 * A05d BARITONE SAXOPHONE — the look, drawn only from the shared saxophone
 * family: the baritone and its player, standing or seated, the face-on
 * figure for ORIENT, and the family's HOW IT SOUNDS and WHERE IT SITS pages
 * with the baritone's words.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { makeSaxLessonArt } from '../shared/sax/saxLessonArt';
import { A05D_PLAN } from './plan.ts';
import { saxBefore, saxHearing } from '../shared/sax/saxWords.ts';
import { BARITONE_SAX } from './geometry.ts';

export const A05D_ART: LessonArt = makeSaxLessonArt(BARITONE_SAX, {
  figureA11y: 'A baritone saxophone seen face-on, upright: the black mouthpiece at the top left, the neck rising into a loop above the body, the long brass body with its key cups, rods and pearl touches, the bow at the bottom, and the big bell curving up beside the body, with the low A key near its rim.',
  sound: {
    breathNote: 9,
    subject: 'A baritone saxophone face-on',
    bellNote: 'The baritone’s holes are spread along a long body, so the place where a note leaves the horn moves a long way between the lowest and the highest notes — one reason a farther mic, or the triangle (a mic as far away as the horn is long), takes in more of the horn.',
    registerNote: 'The drawing shows a simplified cone. A real saxophone has two octave vents — the neck’s and the body’s — that the octave key switches between; each one sits close to a still point of the notes it serves.',
    silentNote: 'This lab never plays a sound and draws no frequency curve for the baritone: how a real baritone sounds depends on the horn, the mouthpiece, the reed and the player. The pictures show where the sound comes from and where it leaves.',
    reveal: 'Most of a note leaves at the first open hole — the open hole nearest the mouthpiece — and the open holes just past it. The high harmonics travel on to holes farther down and to the bell, which also carries the lowest notes.',
  },
  setting: {
    ...A05D_PLAN,
    nearA11y: 'A baritone player from above, the big horn hanging to their right, the bell’s wide swing hatched around it; a music stand in front, a tenor and an alto along the row to the left, the drum kit behind.',
    wideA11y: { stage: 'The player on a stage, from above: the player’s wedge in front, another wedge to the side, the audience below.', studio: 'The player in a studio room, from above, with a main pair on a tall stand in front of the section; beside each player a headphone mixer on its stand, each wired back to the control room at the room’s edge.' },
    nearLanding: 'Tap anything around the player — or step through ITEM — to see what it means for a baritone mic. There is nothing to answer yet.',
    nearIdle: 'The baritone hangs on its harness to the player’s right; the big horn swings widely as they turn, and the hands never leave the keys. The other saxes and the drums are neighbors a baritone mic will hear.',
    stageIdle: 'Two floor monitors: the player’s own wedge in front, and another player’s to the side. Monitors, the PA and a loud band all reach a baritone mic.',
    studioIdle: 'No monitors on the floor: each player hears the band on headphones, from a personal mixer beside them. The room is part of the picture now, and so is a main pair when the baritone plays in a section.',
    before: saxBefore('baritone'),
    hearing: saxHearing,
  },
});
