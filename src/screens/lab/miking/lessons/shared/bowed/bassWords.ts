/**
 * THE DOUBLE BASS's page words, shared by C06a (plucked) and C06b (bowed):
 * one function per playing approach, so the two lessons read as one
 * instrument and differ only where plucking and bowing differ.
 * Starting-points voice (owner ruling 2026-10-04): no sources on screen.
 */
import type { LessonCopy } from '../../../engine/model/copy.ts';
import type { SettingItem } from '../../../engine/model/types.ts';

export type BassKind = 'pluck' | 'bow';

export function bassCopy(kind: BassKind, ids: { worked: string; context: string; twoA: string; twoB: string; prefix: string; studioId: string }): Partial<LessonCopy> {
  const bowed = kind === 'bow';
  const hand = bowed ? 'the bow, the bow hand and the bow arm' : 'the plucking hand and the left hand on the neck';
  return {
    variantKey: 'POSTURE',
    variantShort: { standing: 'standing' },
    sceneSubject: { standing: bowed ? 'a double bass, bowed, the bassist standing behind it' : 'a double bass, plucked, the bassist standing behind it' },
    viewTag: { side: 'SIDE · FROM THE PLAYER’S RIGHT', top: 'TOP · FROM ABOVE' },
    axes: {
      x: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: 'Toward the audience or toward the bassist. Distances are read from the strings just above the bridge, or from the part the starting point names.' },
      y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The bass leans back toward the player, so “in front of the strings” points a little upward.' },
      z: { plus: 'to player’s right', minus: 'to player’s left', label: 'ACROSS', blurb: 'Toward the bassist’s left (the G side) or right (the E side).' },
    },
    instrument: {
      figureBadge: 'A double bass face-on, and its bow · every part named',
      figureLabel: 'A double bass seen face-on with its bow.',
      partsBadge: bowed ? 'A double bass, bowed · tap a part to name it' : 'A double bass, plucked · tap a part to name it',
      partsLooking: { side: 'Side view · from the bassist’s right', top: 'Top view · from above' },
      partsIdle: bowed ? 'The bow sets the strings vibrating; the bridge carries their vibration into the large body — the next step shows how. The bassist stands behind the bass, and the bow sweeps across the strings just above the bridge.' : 'The fingers pull the strings and let them go; the bridge carries their vibration into the large body — the next step shows how. The bassist stands behind the bass and plucks near the lower end of the fingerboard.',
      variantNotes: {},
    },
    placement: {
      workedZone: { standing: ids.worked },
      workedLine: 'This starting point also reads how far the mic is from {line}: the dashed line the strings follow.',
      workedAim: 'Aim it back at the bridge area — the lab counts it as aimed while the mic points within about 25° of the strings just above the bridge. Distance, height and angle are separate things to try.',
      workedClear: bowed
        ? 'Keep the mic clear of every part: the bow’s full sweep on both sides, the bow hand and arm, the left hand, the endpin and the feet. Clearance comes first, and the bassist stops before a real mic moves.'
        : 'Keep the mic clear of every part: the plucking hand, the left hand on the neck, the bassist, the endpin and the feet. Clearance comes first, and the bassist stops before a real mic moves.',
      blocked: {},
      reveal: 'Moving the mic higher, toward the fingerboard, tends to bring more finger (or bow) sound and a clearer pitch. Moving it lower, toward the front of the body and an f-hole, tends to bring more body and output. Moving it farther away tends to bring more of the whole instrument and the room. Basses and rooms vary, so “it depends on this bass” is a fair answer too.',
      typeNotes: {
        sdcCard: 'Ideas to try: start out in front, a little above the bridge; then change one thing at a time — the mic a little higher toward the fingerboard, or a little lower toward the front of the body — and play low and high notes, soft and strong, each time.',
        strMini: 'Ideas to try with a miniature: keep its clip on the two outer strings below the bridge (not on the bridge itself), then change only the capsule’s angle. Aiming it toward an f-hole gives more level.',
      },
      note: 'Clearance comes first: stop the bassist before moving a real mic. A mic, clip or cable anywhere ' + hand + ' can reach, or a stand that could tip onto the bass, is in the wrong place, whatever the distance readout says.',
      availableLead: 'Starting points for this mic',
      learn: {
        intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the part it names — the strings just above the bridge, an f-hole, or the bridge’s foot. They are starting points, not rules: move from there and listen — there is no single right answer, and every bass, bassist and room is different.',
        separate: 'Distance, height and angle are separate variables: change one at a time, and play low and high notes, soft and strong, each time — a low note can boom because of the room, not the mic. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm.',
        clearance: bowed
          ? 'Clearance comes first. Stop the bassist before moving a mic; keep the mic, stand, clip and cable clear of the bow’s full sweep (both ends, every string), the bow arm, the endpin and the feet. The bow’s keep-clear area appears as the mic gets close and shows roughly where the bow travels. If the lab stops a move, the area turns red and you see the reason. A stand must never be able to tip onto the bass.'
          : 'Clearance comes first. Stop the bassist before moving a mic; keep the mic, stand, clip and cable clear of the plucking hand’s reach, the left hand’s path along the neck, the endpin and the feet. A stand must never be able to tip onto the bass.',
        tendencies: 'Moving toward the fingerboard tends to bring more attack and a clearer pitch. Moving toward an f-hole tends to bring more body and output, with the risk of a boomy note. Very close, a directional mic adds low end (proximity effect). These are ideas to try, not guarantees.',
      },
    },
    context: {
      zone: ids.context,
      typeId: 'sdcCard',
      patterns: [
        { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
        { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
        { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
      ],
      micNoun: 'A small condenser',
      shield: ['bw.body', 'bw.bodyUpper', 'bw.bodyWaist'],
      azMax: 70,
      elMax: 45,
      aimBlurb: 'Turn the mic’s front up to 70° either way — the bass stays in front of the mic, a little off its axis.',
      plan: { u0: -900, u1: 1900, v0: -900, v1: 1750 },
      side: { u0: -1000, u1: 1900, v0: -1520, v1: 860 },
      target: 'drums',
      frontIds: [],
      targetWord: 'drum kit',
      looking: 'Top view · mic in front of the bass',
      prompt: 'The drum kit stays where the drummer needs it. Turn the MIC (AIM) or change its PATTERN until the kit sits where the mic rejects sound most, while the mic still points at the bass.',
      activityDone: 'done — your aim or pattern put the kit in a null',
      deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there — and least at low frequencies, which is where a bass and a kick drum are strongest. Use the null to help you aim the mic, but do not expect silence.',
      cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). The kit is off to the side, not behind — turning the mic to put the kit there may also point the mic away from the bass.',
      shieldNote: 'The bass’s large body also REFLECTS the drums and the PA back into the front of a mic aimed away from them — the free-field pattern (measured with nothing nearby) cannot show that. If the pattern alone fails, move the bassist, the drummer, the amp or the mic.',
      studioId: ids.studioId,
      studioPrompt: 'You are in a studio with a good isolated room. What could an omni mic add to the bass sound?',
      studioNote: 'In a good isolated room, an omni can capture the whole instrument and the room without the low-end boost that a directional mic adds up close (proximity effect); a directional mic helps when the drums are close. Switch back to LIVE for the kit exercise.',
      learn: {
        intro: 'These are examples to compare, not rules: a natural room sound and a focused band sound ask for different choices.',
        points: [
          { title: 'PERSPECTIVE', text: 'Studio: one mic in front of the bridge at a moderate distance, then a little higher and lower. Live: what does the acoustic bass already give the room, and what must the PA add?' },
          { title: 'SPILL', text: 'Moving the mic closer and aiming its rejection at the drums gives more bass and less kit — but the bass’s body reflects the kit into the mic too.' },
          { title: 'PICKUP AND MIC', text: 'On a loud stage a properly installed pickup often carries the low end, and the mic adds acoustic detail as far as feedback allows — each on its own channel.' },
          { title: 'FEEDBACK', text: 'A resonant bass can feed back. Turn down whatever is feeding back, move the speaker, the bass and the mic relative to each other, and check the pickup channel separately.' },
        ],
        body: 'With a drum kit beside the bassist, you can aim the pattern’s rejection at the kit. But low frequencies are hard to reject, and the body of the bass reflects the kit into the mic. Moving people and amps is a good answer too.',
        warn: 'No mic position alone prevents feedback: the pattern, the other open mics, the monitors, the bass amp, the system level and the room all matter. Feedback is made on purpose only to ring out a system (to find and cut its feedback notes) — by its operator, at a controlled level.',
      },
    },
    twoMic: {
      // The close mic is the zone's own miniature on its string clip (a
      // full pencil condenser on a stand cannot sit under the strings).
      A: { typeId: 'strMini', pattern: 'supercardioid', zone: ids.twoA },
      B: { typeId: 'sdcCard', pattern: 'omni', zone: ids.twoB },
      learn: [
        'A strong single-mic sound is the reference. A second mic, placed closer, farther away or out in the room, can add attack or space; keep it only if it helps in the mix.',
        'Hear each alone, then the pair in MONO at the levels you would use in the mix. If the body of the sound disappears or notes change unpredictably, move or rebalance a mic first, then compare polarity and timing. Do not let a fixed spacing rule take the place of listening.',
      ],
      warn: 'This simplified graph treats the bass as one point and both mics as hearing the same sound. Read the notch POSITIONS (they follow from the arrival-time difference) and treat their depths as a rough guide. The longer the delay, the lower the first dip reaches into the bass: judge by ear, in mono.',
    },
    practice: {
      gain: `${ids.prefix}.prac.gain`,
      second: `${ids.prefix}.prac.3`,
      mixed: [`${ids.prefix}.mix.1`, `${ids.prefix}.mix.2`, `${ids.prefix}.mix.3`],
      mixedIntro: 'Three cards from earlier modules, mixed: what a distance is measured from, a pattern’s null, and polarity versus delay.',
    },
    terms: {
      instrument: 'the bass',
      aimRef: 'the part it is measured from',
      startIntro: bowed
        ? 'This lesson is about putting a microphone on a bowed double bass (arco) — but first the bass itself: what it is, how the bow keeps its long notes going, and where the bassist stands. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.'
        : 'This lesson is about putting a microphone on a plucked double bass (pizzicato) — but first the bass itself: what it is, how a plucked string makes its sound, and where the bassist stands. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
      startNew: 'Good — NEXT takes you through the bass first. You can change this choice here at any time.',
      refTitle: 'MEASURED FROM',
      otherRef: 'The same number measured from another part of the bass — the top, the bridge’s foot, an f-hole — would put the mic somewhere else.',
      noAim: 'This starting point gives no aim, so the mic simply faces the bass. Distance, height and angle are still separate things to try.',
      clipMount: 'Mount: a clip made for this instrument — on two strings below the bridge, not on the bridge itself — with the owner’s agreement',
      standMount: bowed ? 'Mount: a stable stand placed clear of the bow’s sweep, the endpin and the bassist’s feet' : 'Mount: a stable stand placed clear of the hands, the endpin and the bassist’s feet',
      inPath: 'bass in path',
      facing: 'facing the bass',
      observation: 'Use this sheet with a real bass. Get the bassist’s agreement first, and have the bassist stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    },
  };
}

/** The neighbours on the plan, both lessons. */
export function bassSetting(kind: BassKind): SettingItem[] {
  const bowed = kind === 'bow';
  return [
    { id: 'bass', label: 'the double bass and the bassist', short: 'BASS', note: 'The bass stands on its endpin, leaning back against the bassist, who stands behind it. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'upright_bass_plucked/GEOMETRY_PROPOSAL.md §1 (drawing defaults)' }, tag: 'THE INSTRUMENT', scene: 'all' },
    bowed
      ? { id: 'hands', label: 'the bow’s sweep and the bow arm', short: 'BOW', note: 'The bow crosses the strings a little above the bridge and can travel the full length of its hair in both directions. It reaches farthest to the bassist’s right when the tip of the bow is on the strings. No mic, stand or cable goes in its path.', prov: { kind: 'illustrative', reason: 'upright_bass_bowed/GEOMETRY_PROPOSAL.md bow envelope' }, tag: 'KEEP CLEAR', scene: 'kit' }
      : { id: 'hands', label: 'the plucking hand and the left hand', short: 'HANDS', note: 'The right hand plucks between the bridge and the lower end of the fingerboard, usually nearer the fingerboard; the left hand moves along the neck. A mic, a clip and a cable stay clear of both.', prov: { kind: 'illustrative', reason: 'env.ub.pluck (proposal)' }, tag: 'KEEP CLEAR', scene: 'kit' },
    { id: 'endpin', label: 'the endpin and the feet', short: 'ENDPIN', note: 'The endpin’s point and the bassist’s feet share the floor. Keep stand bases and cables away — and never set a stand where it could tip onto the bass.', prov: { kind: 'illustrative', reason: 'proposal: endpin r 150, feet zone' }, tag: 'KEEP CLEAR', scene: 'kit' },
    { id: 'drums', label: 'the drum kit', short: 'DRUMS', note: 'In a band the kit is often close by, and it is loud. The bass’s large body reflects the drum sound back into a mic that is aimed away from the kit.', prov: { kind: 'illustrative', reason: 'a typical small-band layout (Lab 1’s shared kit)' }, tag: 'SPILL', scene: 'kit' },
    { id: 'piano', label: 'the piano', short: 'PIANO', note: 'In a jazz trio the piano is the other neighbor: farther away, but still heard by the bass mic.', prov: { kind: 'illustrative', reason: 'a typical trio layout' }, tag: 'SPILL', scene: 'kit' },
    { id: 'wedge', label: 'the bassist’s wedge (monitor)', short: 'WEDGE', note: 'On a stage, a floor monitor sits in front of the bassist, facing back, with a bass amp nearby. Point them so their sound does not hit the body of the bass or the mic.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
    { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Live, the audience hears the acoustic bass only a little; the PA — fed by a pickup, a mic or both — carries most of it.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
    { id: 'room', label: 'the room', short: 'THE ROOM', note: 'There are no wedges here, but the room’s modes (low frequencies that build up between the walls) can make one note boom. Check the room before reaching for EQ.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
  ];
}

export const BASS_HEARING = 'Protect your hearing on loud stages and during soundcheck. NIOSH advises no more than 85 dBA averaged over an 8-hour day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — a mic’s maximum SPL rating says nothing about them. Manage the exposure time, keep monitoring sensible, and use hearing protection where it is loud.';
