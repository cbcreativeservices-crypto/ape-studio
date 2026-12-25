/**
 * M03 RACK AND FLOOR TOMS — the pages' tom words (engine/model/copy.ts).
 * Starting-points voice (owner ruling 2026-10-04): no sources, brands or
 * badges. Numbers are from toms/SOURCES.md or named drawing defaults.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { FLOOR, TOM2 } from './model.ts';

export const TOMS_COPY: LessonCopy = {
  variantKey: 'DRUM',
  variantShort: { rack: 'the rack toms', floor: 'the floor tom', open: 'floor tom, bottom head off' },
  sceneSubject: {
    rack: 'the 10 in and 12 in rack toms on their holder over the kick',
    floor: 'the 16 in floor tom on its legs',
    open: 'the 16 in floor tom with its bottom head removed',
  },
  viewTag: { side: 'SIDE · CUTAWAY', top: 'TOP' },
  axes: {
    x: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: 'Toward the audience or toward the player, from the center of the drum in view.' },
    y: { plus: 'below the head’s center', minus: 'above the head’s center', label: 'HEIGHT', blurb: 'Up or down, from the center of the drum in view. Distances are measured straight out from the head that the zone names.' },
    z: { plus: 'to player’s right', minus: 'to player’s left', label: 'ACROSS', blurb: 'Toward the player’s left or right, from the center of the drum in view.' },
    origin: { rack: TOM2.c, floor: FLOOR.c, open: FLOOR.c },
  },
  instrument: {
    figureBadge: 'The rack toms, the 12 in cut open',
    figureLabel: 'Side view of the rack toms: the 12 in tom cut open and tilted toward the player, its batter head on top and resonant head below, the 10 in tom behind it, on a holder standing on the kick, the crashes above and a stick at the strike.',
    partsBadge: 'Switch DRUM for the rack pair or the floor tom · tap a part to name it',
    partsLooking: { side: 'Side view · the tom cut open', top: 'Top view · the toms from above' },
    partsIdle: 'The sticks strike the batter head on top. The air inside drives the resonant head below — no wires, unlike a snare. Switch DRUM to see the floor tom.',
    variantNotes: { open: 'BOTTOM HEAD OFF: some players run a tom this way, and a mic can then go inside. It changes the drum. Do not take a head off to match a lesson; it is the player’s choice.' },
  },
  sound: {
    strikes: [
      { id: 'c', label: 'CENTER', mm: 0, blurb: 'The exact center of the head.' },
      { id: '2', label: 'OFF CENTER', mm: 2 * 25.4, blurb: '2 in (51 mm) from the center.' },
      { id: '4', label: 'NEAR THE EDGE', mm: 4 * 25.4, blurb: '4 in (102 mm) from the center, about 2 in from the edge of a 12 in head.' },
    ],
    strikeDefault: '2',
    striker: 'STICK',
    strikerPhrase: 'the stick',
    subject: 'Side view of the tom, cut open',
    looking: { rack: 'Side view · the 12 in tom cut open', floor: 'Side view · the floor tom cut open', open: 'Side view · the floor tom, bottom head off' },
    cells: [
      { k: 'BATTER', at: ['AT REST', 'PUSHED IN', 'PUSHED IN', 'RINGING'], flex: 1.1 },
      { k: 'BOTTOM HEAD', at: ['AT REST', 'AT REST', 'PUSHED OUT', 'RINGING'], byVariant: { open: ['NONE', 'NONE', 'NONE', 'NONE'] }, flex: 1.3 },
      { k: 'AIR', at: ['AT REST', 'SQUEEZED', 'PUSHING', 'RINGING'], byVariant: { open: ['AT REST', 'SQUEEZED', 'OUT THE END', 'OUT THE END'] }, flex: 1.2 },
    ],
    reveal: 'The squeezed air pushes the bottom head OUT, away from the batter — both heads move the same way at that moment. The two heads are coupled through the air inside.',
    after: 'Then both heads keep ringing for a while — the BODY of the tom, often a clear pitch. How long it rings depends on the tuning, the damping and the drum (the Drum Tuning Lab covers that).',
    shapesNotes: [
      'A strike sets each shape moving only as much as that shape moves at the strike point. At the exact center, every shape with a still line across the head stands still — so a center strike drives only the ring-shaped ones, the lowest shape among them. Off center, more shapes join in.',
      'This is a simplified head with no air around it. On a real tom, the air inside and the second head change these numbers. The next step shows the two heads working together.',
    ],
    coupledSubject: 'Side view of the tom',
    coupledNote: 'One stroke sets both going; the sound you hear is the two together. With the bottom head off there is no pair: the air simply leaves through the open end — the drum rings differently.',
    silentNote: 'This lab never plays a sound and draws no frequency curve for the drum: how a real tom sounds depends on its size, the heads, the tuning, the damping, the stick and the player. A bigger tom at a similar tension rings lower. The pictures show where the sound comes from and where it leaves.',
  },
  setting: {
    kitA11y: 'The drum kit from above: the two rack toms over the kick and the floor tom at the player’s right, ringed in amber; the snare and hi-hat on the left, the cymbals above, and the throne.',
    kitLanding: 'Tap anything around the toms — or step through ITEM — to see what it means for a tom mic. There is nothing to answer yet.',
    kitIdle: 'The rack toms sit over the kick on a holder; the floor tom stands on its legs beside the player’s right leg. Cymbals hang above them, and the sticks travel across all three.',
    leftHanded: 'Many left-handed players set the kit up mirrored — the floor tom on the left, the rack toms ordered the other way.',
    stageA11y: 'The kit on a stage, from above: the drummer’s fill beside the throne, a downstage wedge on the audience side, and the audience and PA at the bottom.',
    studioA11y: 'The kit in a studio room, from above: no monitors on the floor; the room’s walls around it.',
    stageIdle: 'Two floor monitors: the drummer’s own fill monitor beside the throne, and another player’s wedge on the audience side. On a loud stage the cymbals are a tom mic’s loudest neighbors.',
    studioIdle: 'No monitors on the floor. The overheads — if they are up — may already carry the toms.',
    before: [
      { title: 'ASK THE PLAYER FIRST', text: 'Listen to the tom parts at full strength — the fills, the rim hits and the cymbals near them. Do the toms need their own channels, or do the overheads already carry them? Check that the drums, mounts and heads work as intended: tuning and damping are the player’s (the Drum Tuning Lab covers them), and a mic cannot fix a rattle or a pitch that bends.' },
      { title: 'WORK WITH THE DRUMS AS THEY ARE', text: 'The drums are the player’s. No clamp goes on a hoop, and no head comes off, without their agreement.' },
    ],
  },
  placement: {
    workedZone: { rack: 'tom2.top', floor: 'floor.top', open: 'floor.top' },
    workedLine: 'This starting point also places the mic relative to {line}: “over the tom” is drawn as a band from about 4 cm in to 4 cm out from the edge.',
    workedAim: 'Aim it at the head. The lab accepts your aim while the mic’s axis meets the batter head. On a tilted tom, “above the head” is measured square to the head, not straight up. Distance, height and angle are separate things to try.',
    workedClear: 'Keep the mic clear of every part: the sticks’ path across the toms, the cymbals above, the holder and the hoops. Clearance comes first, before any suggested distance, and the drummer stops before a real mic moves.',
    blocked: {},
    reveal: 'Moving toward the center tends to bring more low end; toward the rim, more attack. Drums vary, so “it depends on this drum” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear, not a promised result.',
    typeNotes: {
      tomDynSuper: 'Ideas to try: keep the distance and swing the aim from the rim toward the center; then, separately, change the height. On a crowded rack, notice where the mic’s rear points — toward a crash, or not.',
      clipDynCard: 'Ideas to try with a clip-on: keep the clamp clear of the tuning rods and of the part of the rim the sticks hit, then change only the angle.',
      rimCondenser: 'Ideas to try: keep the mic’s head angled at the drumhead, usually not flat to it, and within the gooseneck’s bend limit; listen for how much cymbal it hears.',
    },
    note: 'Clearance comes first: stop the drummer before moving a real mic. Tom fills sweep across all the drums — and the cymbals swing — so check the whole motion, not one stroke.',
    availableLead: 'Starting points for this mic on this drum',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the head it names. They are starting points, not rules: move from there and listen — there is no single right answer, and every tom is different.',
      separate: 'Distance from the rim, height above the head and the direction of the mic’s axis are separate variables: change one at a time. On a tilted tom, height is measured square to the head. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm — a mic’s acoustic center (the point where it picks up the sound) is not the visible end of its grille, so don’t read distances to the millimeter.',
      clearance: 'Clearance comes first. Stop the drummer before moving a mic; keep the mic, clamp, gooseneck, stand and cable out of the sticks’ path across every tom, the cymbals’ swing, the holder, the floor tom’s legs and the player’s leg. Keep-clear areas appear as the mic gets close and show roughly where to keep clear. If a move is stopped, they turn red and give the reason. Leave more room on a real kit.',
      tendencies: 'Moving toward the rim tends to bring a higher-pitched attack; toward the center, a fuller low end. These are tendencies, and drums vary. With a directional mic, proximity effect also changes the lows at short distances; “closer to the center” does not promise more bass every time.',
    },
  },
  context: {
    variant: 'rack',
    zone: 'tom1.top',
    typeId: 'tomDynSuper',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'smallDynCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'tomDynSuper' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'tomDynSuper' },
    ],
    micNoun: 'A dynamic tom mic',
    shield: ['tom1.shell', 'tom1.batter', 'tom1.reso', 'tom1.hoop'],
    azMax: 45,
    elMax: 30,
    aimBlurb: 'Turn the mic’s front up to 45° either way — the tom stays in front of the mic, a little off its axis.',
    plan: { u0: -700, u1: 800, v0: -780, v1: 900 },
    side: { u0: -600, u1: 900, v0: -1050, v1: 330 },
    target: 'crash1',
    frontIds: ['fill'],
    targetWord: 'crash',
    looking: 'Top view · mic over the 10 in tom',
    prompt: 'The crash stays where the player needs it. Turn the MIC (AIM) or change its PATTERN until the crash sits where the mic rejects the most sound — while the mic still points at the tom.',
    activityDone: 'done — your aim or pattern put the crash in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence. Some cymbal in a tom mic is a natural part of the kit sound.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic points down at the tom, its rear faces up — toward the cymbals above.',
    shieldNote: 'A mic inside a tom (bottom head off) is shielded by the shell, which a free-field pattern (measured in open air) ignores. Real patterns change with frequency, and cymbals are loud, so treat this picture as a rough idea, not a prediction.',
    studioId: 'tm.ctx.studio',
    studioPrompt: 'A studio session: do the toms need their own mics at all?',
    studioNote: 'In the studio, a good overhead or room perspective can be the main kit sound; tom mics add focus when they help. You can try many placements, stopping the drummer before each move. Switch back to LIVE for the cymbal exercise.',
    learn: {
      intro: 'These choices depend on the situation, not on genre rules: a wide or omni mic between toms can suit a controlled room, and a tight pattern can serve a quiet studio session.',
      points: [
        { title: 'ROLE OF THE OVERHEADS', text: 'Studio: a useful overhead or room perspective can be the main kit sound; tom mics add focus. Live: check what the acoustic kit already gives the room before adding tom channels.' },
        { title: 'HOW MUCH ISOLATION', text: 'Studio: more distant or shared perspectives may be wanted when the room and the spill are part of the sound. Live: close, directional mics may help the drum stand out from loud cymbals and stage spill — test the pattern and the position.' },
        { title: 'CHANNEL COUNT', text: 'Studio: one mic per tom allows independent balance; a shared mic keeps one combined perspective. Live: fewer open mics are simpler and help with feedback — individual mics can still be right on a large, loud stage.' },
        { title: 'MOUNTING', text: 'Studio: you can stop the session and move a mic carefully. Live: the stage vibrates and bands change over, so secure, repeatable mounts and protected cables matter.' },
      ],
      body: 'Rack toms usually sit under crash or ride cymbals: physical placement can matter more than the mic model. A pattern’s rejection helps with a cymbal above — but it does not remove a loud cymbal.',
      warn: 'No tom-mic position alone prevents feedback: the pattern, the other open mics, the monitors, the PA and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'floor',
    A: { typeId: 'tomDynSuper', pattern: 'supercardioid', zone: 'floor.top' },
    B: { typeId: 'rimCondenser', pattern: 'cardioid', zone: 'floor.bottom' },
    opposite: {
      surface: 'floor',
      note: 'The top and bottom mics face the two heads, which move the same way: as the batter head moves down, away from the top mic, the bottom head moves down, toward the bottom mic — so the pair starts in opposite polarity, before any arrival-time difference. This is a simplified picture of the drum’s lowest motion. No one setting is right for every tom pair, so check both states.',
    },
    learn: [
      'A bottom mic on a tom hears the resonant head — its ring and low end — not wires: a different choice from a snare’s bottom mic. Keep it only if it helps the tom in the whole kit.',
      'The same check applies whenever two mics hear one drum — a top and a bottom mic, or a tom mic and the overheads: bring in one channel at a time, compare both polarity states in mono at matched levels, and move or leave out a mic if the tom loses body. The polarity switch turns the signal upside down; it does not remove a delay.',
    ],
    warn: 'The top and bottom mics hear DIFFERENT heads, so this simplified graph shows only the shared part of the sound — not what the pair will sound like. The notch POSITIONS follow from the arrival-time difference and the polarity setting; their DEPTH depends on the two levels, which this graph estimates from distance alone — treat the depths as a rough guide. Judge the pair by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'tm.prac.gain',
    second: 'tm.prac.3',
    mixed: ['tm.mix.1', 'tm.mix.2', 'tm.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reference head, a pattern’s null, and polarity versus delay.',
  },
};
