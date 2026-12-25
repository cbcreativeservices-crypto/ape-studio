/**
 * C09c CELLO — the shared pages' cello words (engine/model/copy.ts).
 * Starting-points voice (owner ruling 2026-10-04): no sources, brands or
 * badges. Every number is from cello/SOURCES.md or a named drawing default.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';

export const CELLO_COPY: Partial<LessonCopy> = {
  variantKey: 'POSTURE',
  variantShort: { seated: 'seated' },
  sceneSubject: { seated: 'a cello, the cellist seated, its endpin on the floor' },
  viewTag: { side: 'SIDE · FROM THE PLAYER’S RIGHT', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: 'Toward the audience or toward the cellist. Distances are read from the bridge, or the part the starting point names.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The cello leans back toward the player, so “in front of the bridge” points a little upward.' },
    z: { plus: 'to player’s right', minus: 'to player’s left', label: 'ACROSS', blurb: 'Toward the cellist’s left (the A-string side) or right (the bow-arm side).' },
  },
  instrument: {
    figureBadge: 'A cello, played seated — the bow’s sweep hatched',
    figureLabel: 'Side view of a seated cellist: the cello leans back against the chest, its endpin on the floor, the bow across the strings just below the fingerboard, and the hatched sweep of the bow on both sides.',
    partsBadge: 'A cello, played seated · tap a part to name it',
    partsLooking: { side: 'Side view · from the cellist’s right', top: 'Top view · from above' },
    partsIdle: 'The bow (or a finger) sets the strings vibrating. The bridge carries that into the hollow body, and the body sends it into the room — the next step shows how.',
    variantNotes: {},
  },
  placement: {
    workedZone: { seated: 'vc.front' },
    workedLine: 'This starting point also reads how far the mic is from {line}: the dashed line the strings follow.',
    workedAim: 'Aim it at the bridge and the top around it — the lab accepts your aim while the mic points within about 25° of the bridge. Distance, height and angle are separate things to try.',
    workedClear: 'Keep the mic clear of every part: the bow’s full sweep on both sides, the bow arm, the cellist, the endpin and the feet. Clearance comes first, before any suggested distance, and the cellist stops before a real mic moves.',
    blocked: {},
    reveal: 'Moving away tends to bring in more of the whole cello, the room and the neighbors. Cellos vary, so “it depends on this cello” is a fair answer too. Each zone’s TENDS TO HEAR line is an idea to check by ear, not a promised result.',
    typeNotes: {
      sdcCard: 'Ideas to try: start about a foot from the bridge, aimed at it; then move one thing at a time — the distance, the height, the angle across the top — and play both the low C and the high A each time.',
      strMini: 'Ideas to try with a miniature: keep the clip on the two outer strings below the bridge, then change only the capsule’s angle — toward the bridge for a natural sound, toward an f-hole for more level.',
    },
    note: 'Clearance comes first: stop the cellist before moving a real mic. A mic, clip or cable anywhere the bow, the bow arm or the endpin can reach is in the wrong place, whatever the distance readout says.',
    availableLead: 'Starting points for this mic',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the part it names — the bridge, or the bridge’s foot. They are starting points, not rules: move from there and listen — there is no single right answer, and every cello and room is different.',
      separate: 'Distance, height and angle are three separate things to try: change one at a time, and play both the lowest and the highest string each time. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm — a mic’s acoustic center (the point where it picks up the sound) is not the visible end of its grille, so don’t read distances to the millimeter.',
      clearance: 'Clearance comes first. Stop the cellist before moving a mic; keep the mic, stand, clip and cable clear of the bow’s full sweep (both ends of the bow), the bow arm, and the endpin and feet on the floor. The bow’s keep-clear area appears as the mic gets close — in red, with the reason, if a move is stopped — and shows roughly where the bow travels; leave more room on a real stage.',
      tendencies: 'Moving closer to the bridge tends to bring more bow and string detail; moving farther away brings more of the whole body and the room. With a directional mic up close, proximity effect also boosts the low frequencies, so the low strings stand out more. These are tendencies, and cellos vary.',
    },
  },
  context: {
    zone: 'vc.front',
    typeId: 'sdcCard',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
    ],
    micNoun: 'A small condenser',
    shield: ['bw.body', 'bw.bodyUpper', 'bw.bodyWaist'],
    azMax: 60,
    elMax: 45,
    aimBlurb: 'Turn the mic’s front up to 60° either way — the cello stays in front of the mic, a little off its axis.',
    plan: { u0: -900, u1: 2100, v0: -1300, v1: 1300 },
    side: { u0: -900, u1: 2100, v0: -1000, v1: 760 },
    target: 'wedge',
    frontIds: [],
    targetWord: 'wedge',
    looking: 'Top view · mic in front of the cello',
    prompt: 'The cellist’s wedge stays where they need it. Turn the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still points at the cello.',
    activityDone: 'done — your aim or pattern put the wedge in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies — which is where the cello’s lowest notes are. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic is aimed down at the cello, its rear points up and out. Sound from the wedge on the floor arrives from below, about 100° off the mic’s axis, so a cardioid rejects it only partly. Tilt the front up, or try a supercardioid or hypercardioid, whose nulls sit nearer this wedge.',
    shieldNote: 'The cello’s large body also REFLECTS a monitor or a nearby drum kit back into the front of the mic, even when the mic points away from it — the free-field pattern (measured in open air) cannot show that. Listen with the monitors on.',
    studioId: 'vc.ctx.studio',
    studioPrompt: 'A studio session, a solo cello, a good room: is a close mic needed at all?',
    studioNote: 'In the studio, a farther mic may carry the whole cello and the room; a close one adds definition when the arrangement needs it. You can try many placements, stopping the cellist before each move. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules: a farther mic can suit a solo in a good room, and a close miniature can suit a quiet stage too.',
      points: [
        { title: 'PERSPECTIVE', text: 'Studio: hear the whole cello in the room first; a farther mic often blends the body and the room. Live: think about what the acoustic cello already gives the audience, and what the PA must add.' },
        { title: 'SPILL AND FEEDBACK', text: 'Studio: neighbors and the room are the spill. Live: monitors, the PA and loud neighbors. A closer mic, the right pattern and the right aim help, but reflections from the cello’s body still reach the mic.' },
        { title: 'MOVEMENT', text: 'A seated cellist sways. A stand mic works well only in one small area, its working zone; a miniature on the strings keeps the same distance as the player moves.' },
        { title: 'MOUNTING', text: 'Studio: you can pause the session and compare carefully. Live: use a clip made for this cello, route the cable away from the endpin and the chair, and check the setup through the cellist’s full range of motion before the show.' },
      ],
      body: 'With a wedge in front of the cellist, aim the mic’s rejection at the wedge: tilt the mic as well as turning it. Some stage sound in a cello mic is normal; the question is how much the music can take.',
      warn: 'No mic position alone prevents feedback: the pattern, the other open mics, the monitors, the system level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    A: { typeId: 'sdcCard', pattern: 'cardioid', zone: 'vc.front' },
    B: { typeId: 'sdcCard', pattern: 'omni', zone: 'vc.far' },
    learn: [
      'Use a second mic only when you have a reason for it: more of the room, a better balance, or support for a main pair. You do not need stereo for one cello. Start with one cello mic you like on its own, and keep the second only if it helps.',
      'When you add a second mic, hear each mic alone, then the pair in MONO at the intended levels. Move or rebalance a mic first; check both polarity states at matched levels only after that — a polarity switch cannot line up every frequency.',
    ],
    warn: 'This simplified graph treats the cello as one point and both mics as hearing the same sound. Real mics at different distances hear different mixes of body and room, so read the notch POSITIONS (they follow from the arrival-time difference) and treat their depths as a rough guide. Judge by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'vc.prac.gain',
    second: 'vc.prac.3',
    mixed: ['vc.mix.1', 'vc.mix.2', 'vc.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: what a distance is measured from, a pattern’s null, and polarity versus delay.',
  },
  terms: {
    instrument: 'the cello',
    aimRef: 'the part it is measured from',
    startIntro: 'This lesson is about putting a microphone on a cello — but first the cello itself: what it is, how the bow and the strings make its sound, and where it sits among the players. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
    startNew: 'Good — NEXT takes you through the cello first. You can change this choice here at any time.',
    refTitle: 'MEASURED FROM',
    otherRef: 'The same number measured from another part of the cello — the top, an f-hole — would put the mic somewhere else.',
    noAim: 'This starting point gives no aim, so the mic simply faces the cello. Distance, height and angle are still separate things to try.',
    clipMount: 'Mount: a clip made for this instrument — on two strings below the bridge — with the player’s agreement',
    standMount: 'Mount: a stand placed clear of the bow’s sweep, the bow arm and the player’s feet',
    inPath: 'cello in path',
    facing: 'facing the cello',
    observation: 'Use this sheet with a real cello. Get the cellist’s agreement first, and have the cellist stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
