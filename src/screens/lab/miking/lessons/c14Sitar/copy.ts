/**
 * C14 SITAR — the pages' words, built by the strings copy (starting-points
 * voice; no sources, brands or badges), with the sitar's own fifth event
 * (the sympathetic strings answering).
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { stringsCopy } from '../shared/guitars/stringsCopy.ts';
import { familyWords, type Noun } from '../shared/guitars/stringsContent.ts';
import { C14_BUILT, C14_SHIELD } from './geometry.ts';

export const SITAR_N: Noun = { one: 'sitar', the: 'the sitar', player: 'sitar player' };
const g = C14_BUILT.scene.sitar!;

const base = stringsCopy({
  n: SITAR_N,
  subject: { sitar: 'a player seated on the floor with a sitar' },
  variantKey: 'INSTRUMENT',
  variantShort: { sitar: 'sitar' },
  figureLabel: 'Front view of a player seated on the floor with a sitar: the large gourd resting on the left foot, its pale soundboard with a broad bone bridge and a small, low bridge under the strings, the long neck rising to the player’s left with nineteen arched frets, seven main strings over the frets and thirteen fine sympathetic strings running under them to a row of small pegs, and an upper gourd behind the top of the neck. The plucking hand is over the board by the neck; the left hand is on the neck.',
  partsIdle: 'The mizrab, a wire pick worn on the finger, plucks a main string. The string swings and grazes the broad bridge, and the bridge drives the board. The sympathetic strings answer the notes that match them. The next step shows how.',
  radiator: 'board',
  strikes: [
    { id: 'near', label: 'CLOSE TO THE BRIDGE', mm: 60, blurb: 'About 6 cm from the bridge — the brightest place.' },
    { id: 'usual', label: 'OVER THE BOARD, BY THE NECK', mm: 150, blurb: 'Over the board, near where the neck begins: a typical place for the mizrab to pluck.' },
    { id: 'middle', label: 'THE MIDDLE', mm: g.nut / 2, blurb: 'The exact middle of the open string.' },
  ],
  strikeDefault: 'usual',
  striker: 'MIZRAB',
  strikerPhrase: 'mizrab',
  soundReveal: 'The strings move very little air on their own: the bridge rocking the BOARD makes most of the sound. On a sitar with sympathetic strings, those strings keep a shimmer ringing after a note that matches them.',
  soundAfter: 'Then the strings, the board and the gourd’s air keep ringing together — the BODY of the note — and the sympathetic strings that match it ring on.',
  shapesNote2: 'This is an ideal string between rigid ends. A real sitar string grazes the broad, curved top of its bridge as it swings, which adds brightness and buzz the ideal string does not have — the jawari sound, set by the player and their bridge maker, never by a mic.',
  coupledNote: 'The board bows in and out around the bridge over the gourd’s air — a simplified picture of the board’s lowest-pitched motion. A close mic hears mostly the part it faces: the board, the bridge or the neck.',
  setting: {
    kitA11y: 'The sitar player from above, seated on a rug: the gourd on the left foot, the neck rising to the left past the shoulder; the tabla player beside, a tanpura player behind.',
    kitIdle: 'A seated sitar player needs the space around them. Leave room for the mizrab hand over the board, the left hand that travels along the neck and pulls strings sideways for bends, the gourd on the foot and the crossed legs, and keep their view clear.',
    leftHanded: 'A left-handed player holds the sitar the other way around. The neck rises to the other side, so the mics, stands and cables that keep clear of it move to the other side too.',
    stageA11y: 'A concert stage from above: the sitar player on a rug with a floor wedge in front, the tabla beside, a tanpura behind, the PA at the front corners and the audience edge.',
    studioA11y: 'A studio room from above: the sitar player on a rug, no monitors on the floor, the walls around them.',
    stageIdle: 'A wedge in front, the tabla beside, the PA facing out. Keep the number of open mics low.',
    studioIdle: 'No monitors on the floor. A quiet, good room lets the sitar’s bloom and decay be part of the picture.',
    before: [
      { title: 'ASK THE PLAYER FIRST', text: 'Which sitar is it, and does it have sympathetic strings or a second gourd? Ask to hear the slow opening, the bends pulled across the frets, the strongest strokes, the drone strokes and a note left to die away. Hear it unamplified from a normal listening place, and ask how much of the bridge’s buzz the player wants to hear. Do not promise a shimmer the instrument does not have.' },
      { title: 'NAME EVERY PATH', text: 'A microphone in the room hears the air around the sitar. A pickup, if the sitar has one, is a separate electrical path. Check that it is fitted properly and that the input is right for it. Label each one for what it is.' },
    ],
  },
  workedZone: { sitar: 'low' },
  workedLine: 'This starting point sits near {line}, an imaginary line straight out from that part of the board.',
  workedAim: 'Angle the mic in at the bridge and the body, not at one small spot. The lab accepts your aim while the line the mic points along (its axis) meets the board within about 11 cm of the main bridge.',
  clearWhat: 'the mizrab hand, the left hand’s travel along the neck, the gourd and the player’s view',
  placementReveal: 'Moving the mic toward the bridge tends to bring more attack and buzz; toward the neck, more string character, shimmer and fret noise; farther back, more of the whole instrument and the room. Every sitar and room differs, so “it depends on this sitar” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear, not a promised result.',
  typeNotes: {
    sdcCard: 'Ideas to try: begin low, toward the bridge and the body; then change one thing — a little farther back, or a second mic high toward the neck — and listen to a slow opening and a strong stroke each time. With an omni capsule, this mic suits the close spot below the bridge: being that close helps the sitar stand out from room noise.',
    instDynCard: 'Ideas to try with a dynamic: low toward the bridge on a stage, angled in; listen for extra bass from being so close (the proximity effect) and for too much buzz.',
  },
  learnSeparate: 'Distance, position along the sitar and angle are separate variables: change one at a time and compare at matched levels. Distances are measured to the mic’s FRONT and rounded to about 5 mm.',
  learnTendencies: 'A mic low toward the bridge captures most of the sitar’s sound by itself. A mic high toward the neck adds string character and shimmer. A close omni below the bridge gives attack and buzz, with some of the room. A mic farther back gives the whole instrument, its decay and the room.',
  context: {
    zone: 'low',
    shield: C14_SHIELD,
    plan: { u0: -800, u1: 1400, v0: -750, v1: 1400 },
    side: { u0: -800, u1: 1400, v0: -900, v1: 340 },
    frontIds: ['tabla'],
    looking: 'From above · mic low, toward the bridge',
    points: [
      { title: 'ONE MIC FIRST', text: 'Live, begin with one directional mic toward the bridge and the board, at the safest useful distance. Being close helps the sitar stand out from the stage, but the monitors and the sitar’s own body still limit how loud you can go before feedback.' },
      { title: 'THE TABLA', text: 'Sound from the tabla beside the sitar reaches the sitar mic from the side. Turning that mic so its null faces the tabla also changes the sitar’s tone. Distance, balance and the tabla’s own mics help more.' },
      { title: 'STUDIO', text: 'Build the sound with one mic. If the room suits the music, compare that sound with a mic farther back or a pair of mics. Judge the quiet opening and the decay, not only the strong strokes.' },
      { title: 'A PICKUP', text: 'If one mic cannot give the level the stage needs, you can add a pickup, on its own labeled channel or blended with the mic. Check that it is fitted properly and that the input is right for it.' },
    ],
    body: 'With a wedge in front, you can aim the pattern’s rejection at it, but patterns often reject least at low frequencies.',
    studioId: 'st.ctx.studio',
    studioPrompt: 'Picture a quiet studio with a good room, and tabla in the same session. Where would you begin?',
    studioNote: 'In a good room a farther mic, or a pair, can carry the sitar’s bloom and decay. You can try many placements, stopping the player before each move. Switch back to LIVE for the wedge exercise.',
  },
  twoMic: {
    A: 'low',
    B: 'high',
    learn: [
      'The low mic faces the bridge and body, and the high mic faces the neck. Begin with the low one alone. Add the high one only when you can hear what it brings: more string character and more shimmer.',
      'When you add the high mic, solo each mic, then hear the pair in MONO at matched levels, through slow and fast phrases. Listen for a hollow body or a disappearing decay. Move or rebalance a mic before reaching for polarity; polarity cannot remove a timing difference.',
    ],
  },
  practice: { prefix: 'st', mixedIntro: 'Three cards from earlier modules, mixed: a reference point, a pattern’s null, and polarity versus delay.' },
  words: familyWords(SITAR_N),
});

export const C14_COPY: LessonCopy = {
  ...base,
  // The neck rises at 45°: the lane moves across the scene, not along the neck.
  axes: { ...base.axes, x: { plus: "to the player’s left", minus: "to the player’s right", label: "LEFT–RIGHT", blurb: "Across the scene: toward the player’s left (the neck side) or right (the gourd side)." } },
  sound: {
    ...base.sound,
    cells: [
      { k: 'STRING', at: ['PULLED', 'SWINGING', 'SWINGING', 'SWINGING', 'SWINGING'], flex: 1.1 },
      { k: 'BOARD', at: ['AT REST', 'BARELY', 'DRIVEN', 'RADIATING', 'RADIATING'], flex: 1.1 },
      { k: 'SYMPATHETIC', at: ['STILL', 'STILL', 'STILL', 'STILL', 'ANSWERING'], flex: 1.3 },
    ],
  },
};
