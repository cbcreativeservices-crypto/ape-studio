/**
 * M01 KICK DRUM — the pages' kick words (engine/model/copy.ts). Moved here
 * VERBATIM from the shared pages when Lab 1's second lesson arrived
 * (2026-10-04): what the learner sees on M01 is unchanged. Owner ruling
 * 2026-10-04 applies (starting points; no sources, brands or badges).
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { KICK_ANCHORS } from './geometry.ts';

const IN = 25.4;
const PORT = KICK_ANCHORS['bd.port.center'];

export const KICK_COPY: LessonCopy = {
  variantKey: 'FRONT HEAD',
  variantShort: { ported: 'ported front head', intact: 'intact front head' },
  sceneSubject: { ported: 'a 22 × 18 in bass (kick) drum with a ported front head', intact: 'a 22 × 18 in bass (kick) drum with an intact front head' },
  viewTag: { side: 'SIDE · CUTAWAY', top: 'TOP · CUTAWAY' },
  axes: {
    x: { plus: 'past batter', minus: 'before batter', label: 'ALONG the drum', blurb: 'Toward or away from the batter head. Each starting point says which head its distance is measured from.' },
    y: { plus: 'below axis', minus: 'above axis', label: 'HEIGHT', blurb: 'Up or down. The lab does not show the height above the floor.' },
    z: { plus: 'to player’s right', minus: 'to player’s left', label: 'ACROSS', blurb: 'Toward the player’s left or right.' },
    surfaceY: 'A boundary plate rests on the pillow: its height is set by the cushioning.',
  },
  instrument: {
    figureBadge: 'A 22 × 18 in kick, cut open so you can see inside',
    figureLabel: 'Side view of a 22 × 18 in bass (kick) drum, cut open: the batter head on the player\'s side with the pedal and beater, the shell, and the front head facing the audience.',
    partsBadge: 'A 22 × 18 in kick, cut open · tap a part to name it',
    partsLooking: { side: 'Side view · the drum cut open', top: 'Top view · the drum cut open' },
    partsIdle: 'The beater strikes the batter head. Both heads, the air inside, the shell, the tuning and any damping all shape what you hear — the next step shows how.',
    variantNotes: { intact: 'An INTACT front head has no port. Switch FRONT HEAD to see a ported one. Work with the drum as the player brings it — no need to cut a port to match a diagram.' },
  },
  sound: {
    strikes: [
      { id: 'c', label: 'CENTER', mm: 0, blurb: 'The exact center of the head.' },
      { id: '1', label: '1 IN ABOVE', mm: 1 * IN, blurb: '1 in (25 mm) above the center — a common strike point.' },
      { id: '2', label: '2 IN ABOVE', mm: 2 * IN, blurb: '2 in (51 mm) above the center — about as high as a beater usually strikes.' },
    ],
    strikeDefault: '1',
    striker: 'BEATER',
    strikerPhrase: 'the beater',
    subject: 'Side view of the kick, cut open',
    looking: { ported: 'Side view · the kick cut open · ported front head', intact: 'Side view · the kick cut open · intact front head' },
    cells: [
      { k: 'BATTER', at: ['AT REST', 'PUSHED IN', 'PUSHED IN', 'PUSHED IN'], flex: 1.2 },
      { k: 'FRONT', at: ['AT REST', 'AT REST', 'PUSHED OUT', 'PUSHED OUT'], flex: 1.2 },
      { k: 'PORT', at: ['—', '—', 'AIR OUT', 'AIR OUT'], byVariant: { intact: ['NONE', 'NONE', 'NONE', 'NONE'] }, flex: 1 },
    ],
    reveal: 'The squeezed air pushes the front head OUTWARD, away from the player — both heads move the same way at that moment. The two heads are coupled through the air inside.',
    after: 'Then both heads spring back and keep ringing for a while — the BODY of the sound. How long depends on the tuning, the damping and the drum (the Drum Tuning Lab covers that).',
    shapesNotes: [
      'A strike sets each shape moving only as much as that shape moves at the strike point. At the exact center, every shape with a still line across the head stands still — so a center strike drives only the ring-shaped ones, including the lowest shape of all. Beaters usually strike at the center or 1–2 in above it.',
      'This is a simplified head with no air around it. On a real kick, the air inside and the second head change these numbers. The next step shows the two heads working together.',
    ],
    coupledSubject: 'Side view of the kick',
    coupledNote: 'One strike sets both going; the sound you hear is the two together. A port lets some of the squeezed air out — the moving air that can pop a mic at the port.',
    silentNote: 'This lab never plays a sound and draws no frequency curve for the drum: how a real kick sounds depends on the drum, the heads, the tuning, the beater and the player. The pictures show where the sound comes from and where it leaves.',
  },
  setting: {
    kitA11y: 'The drum kit from above: the kick in the middle, its pedal and the throne behind it, the hi-hat and snare to the player\'s left, the floor tom to the right, two rack toms over the kick, and the cymbals above.',
    kitLanding: 'Tap anything around the kick — or step through ITEM — to see what it means for a kick mic. There is nothing to answer yet.',
    kitIdle: 'The kick sits in the middle of the kit, on the floor, with the player behind its batter head. Everything around it is either the player’s space or a loud neighbor.',
    leftHanded: 'Many left-handed players set the kit up mirrored — the hi-hat on the right, the floor tom on the left.',
    stageA11y: 'The kit on a stage, from above: the drummer\'s fill monitor beside the throne, a downstage wedge on the audience side of the kick, and the audience and PA at the bottom.',
    studioA11y: 'The kit in a studio room, from above: no monitors on the floor; the room\'s walls around it.',
    stageIdle: 'Two floor monitors: the drummer’s own fill monitor beside the throne, and another player’s wedge on the audience side. The front head faces the audience and the PA.',
    studioIdle: 'No monitors on the floor. The room itself is part of the picture now.',
    before: [
      { title: 'ASK THE PLAYER FIRST', text: 'Is the front head intact or ported, and what should the kick do — a supportive pulse, a defined attack, a resonant note, or a mix? First, hear the drum by itself, without the PA. If its tuning or damping needs work, agree on it with the player (the Drum Tuning Lab covers that): mic placement cannot fix a drum that does not already make the sound you want.' },
      { title: 'WORK WITH THE DRUM AS IT IS', text: 'The drum is the player’s. Mic the drum they bring — no need to cut a port or change the drum to match a diagram.' },
    ],
  },
  placement: {
    workedZone: { ported: 'in.near', intact: 'reso.level' },
    workedLine: 'This starting point also places the mic relative to {line}: “a little off the line” is drawn as a range you can see.',
    workedAim: 'Face the mic toward {head} — the lab counts anything within ±{tol}° as on target. Distance, height and angle are separate things to try.',
    workedClear: 'Keep the mic clear of every part: the heads, the beater, the damping, the port edge and the pedal. Clearance comes first, before any suggested distance, and the drummer stops before a real mic moves.',
    blocked: { intact: ' A stand mic cannot pass an intact head: mic it from outside.' },
    reveal: 'Moving toward the front head tends to bring more resonance — and drums vary, so “it depends on this drum” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear, not a promised result.',
    typeNotes: { kickDynCard: 'Ideas to try with this kind of mic: a few centimeters from the batter head (lots of attack, dry), or midway between the heads (less attack). Another experiment on a real drum: turn the mic away from where the beater strikes, and listen for whether the attack eases.' },
    note: 'Clearance comes first: stop the drummer before moving a real mic. Port air can pop a mic. If it does, try changing the mic’s angle in the hole rather than pushing it farther in, because pushing it in can narrow the clearance.',
    availableLead: 'Starting points for this mic and head',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the head it names. They are starting points, not rules: move from there and listen — there is no single right answer, and every drum is different.',
      separate: 'Height, distance and angle are separate variables: change one at a time. A starting point that names an aim (“facing the beater”) counts only while the mic faces that head. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm — a mic’s acoustic center (the point where it picks up the sound) is not the visible end of its grille, so don’t read distances to the millimeter.',
      clearance: 'Clearance comes first. Stop the drummer before moving a mic; keep the mic, stand and cable clear of both heads, the beater, the port edge, the damping and the pedal. Keep-clear areas appear as the mic gets close and show roughly where to keep clear. If a move is stopped, they turn red and give the reason. Leave more room on a real kit.',
      tendencies: 'Moving toward the beater side often brings out more attack; moving toward the front head can bring out more resonance. These are tendencies, and drums vary. A directional mic’s lows also change as the mic gets close to a head (proximity effect). How much they change depends on the mic and on the size of the source. Close to a large head, the change is usually smaller than a chart made with a tiny (point) source suggests.',
    },
  },
  context: {
    zone: 'out.edge',
    typeId: 'kickDynSuper',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'kickDynCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'kickDynSuper' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'kickDynSuper' },
    ],
    micNoun: 'A kick dynamic',
    shield: ['kick.shell', 'kick.batter', 'kick.reso', 'kick.resoPorted'],
    azMax: 45,
    elMax: 30,
    aimBlurb: 'Turn the mic up to 45° either way — the front head stays in front of the mic, a little off its axis.',
    plan: { u0: -800, u1: 1650, v0: -780, v1: 1060 },
    side: { u0: -750, u1: 1650, v0: -420, v1: 330 },
    target: 'downstage',
    frontIds: ['fill'],
    targetWord: 'monitor',
    looking: 'Top view · mic just outside the front head',
    prompt: 'The monitor stays where the stage needs it. Turn the MIC (AIM) or change its PATTERN until the downstage wedge sits where the mic rejects the most sound.',
    activityDone: 'done — your aim or pattern put the downstage wedge in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies, where kick feedback usually happens. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). The downstage wedge is also lower than the mic, so with a cardioid only a tilt brings the wedge near the null.',
    shieldNote: 'A mic INSIDE the drum is also shielded by the shell and both heads, which a pattern measured in open air (free field) ignores. Check placement before the performance. Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction.',
    studioId: 'k.ctx.studio',
    studioPrompt: 'A studio session has no wedge to reject. Now the question is different: how much of the room do you want to hear?',
    studioNote: 'In the studio, you can try many placements, stopping the drummer before each move. A second mic can pick up what the first one misses; keep it if it improves the combined sound. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules: an intact front head may be miked from outside on stage, and an internal close mic may suit a studio session.',
      points: [
        { title: 'HOW MUCH ROOM', text: 'Studio: a mic outside the drum or farther away may help when the room adds something useful. Live: stage spill and the limited gain before feedback can be reasons to use a close, directional mic.' },
        { title: 'HOW MANY MICS', text: 'Studio: a second mic can pick up what the first one misses; keep it only if it improves the combined sound. Live: start with only the open mics you need. Every extra one adds spill and can interact with the others.' },
        { title: 'WHAT THE KICK NEEDS TO DO', text: 'Studio: judge the kick against the bass and the rest of the kit. Live: first consider the acoustic kick the audience already hears, and what the PA needs to add.' },
        { title: 'MOUNTING', text: 'Studio: you can try many placements, stopping the drummer before each move. Live: stable, repeatable mounting and a protected cable route matter most during a show.' },
      ],
      body: 'On a real stage the monitors stay where the players need them: you turn the mic or choose its pattern so that a null faces a loud unwanted source. A drummer’s own fill monitor usually sits in front of a kick mic aimed at the drum, where no pattern rejects; the drum itself shields an inside mic.',
      warn: 'No kick-mic position alone prevents feedback: the monitors and PA, channel gain and EQ, the room and the open mics all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    A: { typeId: 'boundaryHalf', pattern: 'halfCardioid', zone: 'in.pillow' },
    B: { typeId: 'kickDynSuper', pattern: 'supercardioid', pose: { p: { x: PORT.x + 90, y: PORT.y, z: PORT.z }, az: 0, el: 0 } },
    learn: [
      'A common idea: a boundary mic inside for the attack, and a kick dynamic near the port for low-frequency weight. The point is to blend two different sounds from the same drum; two mics are not automatically better. First make sure each mic is useful on its own.',
      'When you add the second channel, hear the pair in MONO at the levels you plan to use. Compare both polarity settings at a controlled, matched level, because a louder setting almost always sounds “better” at first. Then check the pair with the rest of the kit. If the pair loses body or turns uneven, adjust position and level, or leave the second mic out.',
    ],
    warn: 'The inside and outside mics hear DIFFERENT surfaces of the drum, so this simplified graph shows only the part of the sound they share — not what the pair will sound like. Judge the pair by ear, in mono, at matched levels. The notch POSITIONS come from the arrival-time difference; their DEPTH depends on the two levels, which the graph estimates from distance alone (1/r). That estimate breaks down a few centimeters from a 56 cm head, so treat the depths as a rough guide only. 3:1 is a spill guideline for mics on different sources; it says nothing about this pair.',
  },
  practice: {
    gain: 'k.prac.gain',
    second: 'k.prac.3',
    mixed: ['k.mix.1', 'k.mix.2', 'k.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reference head, a pattern’s null, and polarity versus delay.',
  },
};
