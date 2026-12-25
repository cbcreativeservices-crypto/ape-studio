/**
 * C10 HARP — the pages' harp words (engine/model/copy.ts). Starting-points
 * voice (owner ruling 2026-10-04): no sources, brands or badges. Numbers from
 * harp/SOURCES.md or named drawing defaults.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { aimedAt, HP } from './model.ts';

const P = HP.boardAt(0.3);

export const HARP_COPY: LessonCopy = {
  variantKey: 'HARP',
  variantShort: { pedal: 'concert pedal harp', lever: 'lever harp' },
  sceneSubject: { pedal: 'a 1.9 m concert pedal harp with its harpist', lever: 'a smaller lever harp with its harpist' },
  viewTag: { side: 'SIDE · THE STRINGS FACING YOU', top: 'FROM ABOVE' },
  axes: {
    x: { plus: 'toward the audience', minus: 'toward the harpist', label: 'FRONT–BACK', blurb: 'Toward the audience (the pillar side) or toward the harpist.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. Distances are read from the surface each starting point names — the soundboard, the crown, the floor.' },
    z: { plus: 'to the harpist’s right', minus: 'to the harpist’s left', label: 'ACROSS', blurb: 'Across the row of strings: to the harpist’s left or right.' },
  },
  instrument: {
    figureBadge: 'A concert pedal harp in profile, the strings facing you, the harpist behind it',
    figureLabel: 'Side view of a concert pedal harp: the soundbox leaning back onto the seated harpist’s right shoulder, the strings standing between the soundboard and the curved neck, the pillar at the front with its crown, the base with its pedals.',
    partsBadge: 'Tap a part to name it',
    partsLooking: { side: 'Side view · the strings facing you', top: 'From above · the strings edge-on' },
    partsIdle: 'The harpist plucks the strings; the soundboard down the front of the soundbox moves the air; air also leaves through the holes in its back. The next page shows how — tap anything here first.',
    variantNotes: { lever: 'LEVER HARP: smaller, with levers on the neck instead of pedals — different proportions and balance. Start from the same kinds of positions, and listen instead of copying the concert harp’s distances.' },
  },
  sound: {
    strikes: [{ id: 'c', label: 'CENTER', mm: 0, blurb: 'Not used by this lesson.' }],
    strikeDefault: 'c',
    striker: 'PLUCK',
    strikerPhrase: 'the pluck',
    subject: 'The harp from the side, one string lit',
    looking: {},
    cells: [],
    reveal: '',
    after: '',
    shapesNotes: [],
    coupledSubject: '',
    coupledNote: '',
    silentNote: '',
  },
  setting: {
    kitA11y: 'The harp and the harpist from above, with the music stand and the chair.',
    kitLanding: 'Tap anything around the harp — or step through ITEM — to see what it means for a harp mic. There is nothing to answer yet.',
    kitIdle: 'The harpist sits close behind the harp, reaching around both sides of the strings, with their feet on the pedals. Everything around the harp is either their space or something a mic will hear.',
    leftHanded: '',
    stageA11y: 'The harp on a stage, from above: the harpist’s wedge downstage, other players, and the audience.',
    studioA11y: 'The harp in a studio room, from above: a spaced pair of mics about 2 m away, toward the room’s center.',
    stageIdle: 'On a stage the harp is quiet beside most instruments: close pickup, careful monitor placement and few open mics help it be heard.',
    studioIdle: 'In a good room, you can record the harp and the room together: try a spaced pair about 2 m or more away.',
    before: [
      { title: 'ASK THE HARPIST FIRST', text: 'Ask for the real passages: low bass notes, high strings, sweeping glissandi, quiet plucks, strong accents, pedal or lever changes. Stand where a mic might go and listen. A resonance on one low note may be part of the music, not a fault.' },
      { title: 'THE HARP IS THE OWNER’S', text: 'Nothing touches the harp without the harpist’s and the owner’s agreement: no tape on the finish, nothing forced into a sound hole, no foam pushed in unless they ask for that technique. Stands, feet and cables stay clear of the pedals or levers, the chair, the hands and the harpist’s view — and nothing swings over the harp or the harpist’s head.' },
    ],
  },
  placement: {
    workedZone: { pedal: 'hp.front', lever: 'lv.front' },
    workedLine: 'This starting point also places the mic relative to {line}: the readout says how far to one side of them the mic is.',
    workedAim: 'Aim it the way the starting point says — the lab accepts your aim while the mic faces that way. Distance, height and angle are separate things to try.',
    workedClear: 'Clear of everything — the strings and the harpist’s hands around them, the pillar, the neck, the pedals and the harpist’s view. Clearance comes first, before any suggested distance.',
    blocked: {},
    reveal: 'Moving closer to the board tends to bring more of one region of the board and its low resonance; farther away, you hear more of the whole harp and the room. Every harp and room is different, so “it depends” is a fair answer too. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      sdcCard: 'Ideas to try with a small condenser: with the omni capsule, step back for the whole harp and the room; with the cardioid, try a spot position that picks out the harp from its neighbors — closer to the board brings more low end.',
      miniOmni: 'Ideas to try with a miniature: only on an approved holder at a sound hole — then compare it with a stand mic before deciding.',
    },
    note: 'Clearance comes first: keep every mic, stand and cable out of the harpist’s reach and view, and off the pedals or levers. Use a secure stand, and never bring a boom over the harp or the harpist’s head.',
    availableLead: 'Starting points for this mic and harp',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic on this harp, measured from the surface it names — the soundboard, the crown, the floor, a sound hole. They are starting points, not rules: move from there and listen — there is no single right answer.',
      separate: 'Distance from the board, height and angle are separate variables: change one at a time. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm — a mic’s acoustic center (the point where it picks up the sound) is not the visible end of its grille, so don’t read distances to the millimeter.',
      clearance: 'Clearance comes first. The harpist’s hands work both sides of the strings; their feet work the pedals; they look past the neck at the music and the conductor. Keep-clear areas appear as the mic gets close. If a move is stopped, they turn red and show the reason. They are rough: leave more room on a real stage.',
      tendencies: 'A close cardioid aimed straight at the middle of the board tends to favor one region and sound boomy. Higher up and looking down, it tends to hear more of the upper strings. Farther away, it hears the whole harp and the room. These are tendencies; harps and rooms vary.',
    },
  },
  context: {
    variant: 'pedal',
    zone: 'hp.front',
    typeId: 'sdcCard',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
    ],
    micNoun: 'A small condenser',
    shield: ['hp.box', 'hp.pillar'],
    azMax: 45,
    elMax: 40,
    aimBlurb: 'Turn the mic’s front up to 45° either way — the soundboard stays in front of the mic, a little off its axis.',
    plan: { u0: -1300, u1: 2200, v0: -1500, v1: 1500 },
    side: { u0: -1300, u1: 2200, v0: -2300, v1: 200 },
    target: 'wedge.harp',
    frontIds: ['wedge.other'],
    targetWord: 'wedge',
    looking: 'Side view · the mic in front of the harp',
    prompt: 'The harpist’s wedge stays where they need it. Turn the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still looks at the soundboard.',
    activityDone: 'done — your aim or pattern put the wedge in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). With the mic up at the harp, looking down at the soundboard, its rear points up and out. Sound from the wedge on the floor in front arrives from below, about 105° off the axis, nowhere near that rear. A supercardioid or hypercardioid rejects most toward the rear but off the axis, nearer where this wedge sits. Check your mic’s actual pattern before you aim it, or move the wedge instead.',
    shieldNote: 'Reduce the level before moving a mic, then retest the gain before feedback. Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction.',
    studioId: 'hp.ctx.studio',
    studioPrompt: 'A solo harp in a good room: what does the room add to the sound?',
    studioNote: 'In a quiet room, step back: a spaced pair about 2 m or more away, toward the room’s center, not too low. Switch back to LIVE for the wedge exercise.',
    learn: {
      intro: 'These are examples to compare, not rules. A distant pair can be right for a solo recording, and a close spot or a concealed miniature can be right for a loud stage.',
      points: [
        { title: 'PERSPECTIVE', text: 'Studio: a spaced pair about 2 m or more from a full-size harp, toward the room’s center. Live: closer — a spot near the pillar, the front view at about 60 cm, or an approved miniature.' },
        { title: 'IN AN ENSEMBLE', text: 'Get the main sound of the band or orchestra right first. Bring a harp spot up only as far as the music needs: a spot near the pillar can pull the harp forward in the mix.' },
        { title: 'TWO SPOTS', text: 'An upper and a lower spot can cover registers one mic misses. They need not be panned apart: much of the harp’s range runs up and down. Check them in mono.' },
        { title: 'MOUNTING', text: 'Live: secure stands, strain relief on the cables so a pull never reaches the harp, and any miniature on a holder the owner approves.' },
      ],
      body: 'You can aim a pattern’s rejection at a wedge, but moving the wedge, using fewer open mics and lowering the level often do more. If the harp has a built-in pickup, listen to the pickup and the mic separately before blending them.',
      warn: 'No mic position alone prevents feedback: the pattern, the monitors, the other open mics, the system level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level. Turn the level down before moving a mic.',
    },
  },
  twoMic: {
    variant: 'pedal',
    A: { typeId: 'sdcCard', pattern: 'cardioid', zone: 'hp.pair' },
    B: { typeId: 'sdcCard', pattern: 'cardioid', pose: aimedAt({ x: P[0] + HP.n[0] * 300, y: P[1] + HP.n[1] * 300, z: 300 }, { x: P[0], y: P[1], z: 0 }) },
    learn: [
      'Two spots about 30 cm from the soundboard — one toward its upper half, one lower — can cover registers one mic misses. One setup to try: bring the upper spot about 6 dB above the lower — a starting point, not a rule.',
      'Then listen: each mic alone, the pair together, and the pair in MONO. Sound from the board reaches the two mics at different times — in mono that can cause comb filtering: some frequencies cancel and others get louder. Moving a mic changes the delay; the polarity switch does not.',
    ],
    warn: 'This simplified graph takes ONE point of the board as the source; a harp is a large, spread-out source, so treat the graph as a rough idea, not a prediction. The notch POSITIONS follow from the arrival-time difference; their DEPTH depends on the levels. Judge the pair by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'hp.prac.gain',
    second: 'hp.prac.3',
    mixed: ['hp.mix.1', 'hp.mix.2', 'hp.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reference surface, a pattern’s null, and polarity versus delay.',
  },
  words: {
    intro: 'This lesson is about putting microphones on a harp — a concert pedal harp or a smaller lever harp — but first the harp itself: what it is, how it makes its sound, and where it sits. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
    newNote: 'Good — NEXT takes you through the harp first. You can change this choice here at any time.',
    mount: {
      stand: 'Mount: a secure stand, kept out of the harpist’s reach and view, off the pedals — never swung over the harp',
      clip: 'Mount: an approved holder at a sound hole, with the owner’s agreement — nothing forced in, nothing taped to the finish',
    },
    workedHead: 'The distance is measured from {head}. On a harp the soundboard, the crown and the floor each give a different number for the same spot — so every starting point names its surface.',
    workedNoAim: 'This starting point names no aim, so the mic simply looks at the harp. Distance, height and angle are still separate things to try.',
    facing: 'looking at the soundboard',
    inPath: 'harp in path',
    sheet: 'Use this sheet with a real harp. Get the harpist’s and the owner’s agreement first, and have the harpist stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
