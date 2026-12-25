/**
 * F04 IMPACTS, LIQUIDS AND TEXTURES — the shared pages' words, on the Foley
 * family's words (shared/foley/foleyCopy.ts) with the lesson's own. No
 * source gives a distance or a splash radius: every number is a drawing
 * default (CORRECTIONS_LOG.md, Lab 6 group 1). The water and electrical
 * safety lines are kept exact in meaning. Starting-points voice.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { foleyCopy } from '../shared/foley/foleyCopy.ts';

export const F04_COPY: Partial<LessonCopy> = foleyCopy({
  what: 'an impact, a liquid or a texture',
  variantKey: 'SOURCE',
  variantShort: { impact: 'an impact', water: 'water', texture: 'a texture', live: 'a live station' },
  sceneSubject: {
    impact: 'a Foley artist bringing a padded block down on a wooden table',
    water: 'a Foley artist pouring water into a shallow basin on a low table',
    texture: 'a Foley artist drawing a dry brush across fabric on a board',
    live: 'a Foley artist at a live theater effects station',
  },
  axesBlurb: 'Up or down. The action — the impact point, the water’s entry, the stroke — is height 0.',
  instrument: {
    figureBadge: 'A Foley artist and a small, safe source · the action at the center',
    figureLabel: 'Side view of a Foley artist at a small, safe source: a padded block on a table, a shallow basin of water, or a brush on a fabric board.',
    partsBadge: 'Impacts, liquids and textures · tap a part to name it',
    partsLooking: { side: 'Side view · from the artist’s right', top: 'From above · the artist and the source' },
    partsIdle: 'An impact is more than its first click. A pour has an entry, a splash, bubbles and a long drip tail. A texture is steady friction with a natural end. Tap the source, then switch SOURCE.',
    variantNotes: {
      impact: 'IMPACT: a padded block on a sturdy table — a safe, controllable hit. No heavy drops, glass, blades or staged falls are needed.',
      water: 'WATER: water only, a small amount, in a stable shallow basin on a non-slip mat, a towel at hand. Mark the splash with no mic in place — every mic, stand, cable and power supply stays outside it.',
      texture: 'TEXTURE: a clean, dry brush across coarse fabric on a board — a steady stroke and its natural end.',
      live: 'LIVE: a small, contained impact at a fixed station beside the stage — no wet effect live without approved containment, cleanup and equipment separation.',
    },
  },
  sound: {
    strikes: [{ id: 'c', label: 'ONE ACTION', mm: 0, blurb: 'One hit, pour or stroke.' }],
    strikeDefault: 'c',
    striker: 'ACTION',
    strikerPhrase: 'the action',
    subject: 'The source drawn large: one hit, pour or stroke',
    looking: { impact: 'The block and the table, drawn large · one hit', water: 'The basin, drawn large · one pour', texture: 'The brush and the board, drawn large · one stroke', live: 'The block and the table, drawn large · one hit' },
    cells: [
      { k: 'HAND', at: ['DRIVES IT', 'DONE', '—', '—'], byVariant: { water: ['POURS', 'POURING', 'POURING', 'DONE'], texture: ['STARTS', 'STROKING', 'STROKING', 'DONE'] }, flex: 0.9 },
      { k: 'ATTACK', at: ['—', 'THE PEAK', 'PAST', 'PAST'], byVariant: { texture: ['—', 'CATCHES', 'RUBS ON', 'PAST'] }, flex: 1 },
      { k: 'BODY · TAIL', at: ['—', '—', 'RINGING', 'THE TAIL'], byVariant: { water: ['—', '—', 'BUBBLES · WALL', 'LONG DRIPS'] }, flex: 1.2 },
    ],
    reveal: 'Each source starts with an attack: the contact, the entry or the first friction. Then comes the body: the table rings, the bubbles and the basin’s wall make sound, or the board resonates. Last, a decay or a long drip tail carries on into the room.',
    after: 'Let the decay or the drips finish before the next action. A close mic reveals the attack and small drops but may miss the body; a farther one hears the source and the room together.',
    shapesNotes: ['The pictures show the order of events and where each starts — never how loud or how long it is. The splash envelope (the area the splash can reach) is only a rough mark: find the real one by rehearsing with no mic in place.'],
    coupledSubject: 'A basin of water drawn large',
    coupledNote: 'The same pour has a sharp start and a long, quiet end: set the gain on its loudest part, and let the tail finish — turning a fader down later cannot undo an overload.',
    silentNote: 'This lab never plays a sound and draws no frequency curve: how a real impact, liquid or texture sounds depends on the material, the force, the amount and the room. The pictures show where the sound comes from.',
    pair: {
      title: 'The hit or the tail',
      badge: 'A simplified picture: when and where, not how loud or how long · motion drawn larger',
      looking: 'A basin of water, drawn large',
      prompt: 'Drag SWING through the pour, then switch MOMENT. Watch where each part of the sound happens.',
      key: 'MOMENT',
      rest: 'mid-pour',
      cells: ['MOMENT', 'WHERE', 'YOU HEAR'],
      together: {
        option: 'THE HIT (THE ENTRY)',
        blurb: 'The water hits the surface and throws up a crown of splash, sharp and brief.',
        short: 'THE HIT',
        title: 'THE HIT',
        card: 'The water hits the surface and throws up a crown of splash. This is the first sharp moment — and the splash can reach a mic that is too close. Set the gain on the loudest part of a rehearsed pour.',
        v0: 'ENTRY',
        sub0: 'the surface',
        v1: 'SPLASH CROWN',
        air: { plus: 'SHARP · BRIEF', minus: 'SHARP · BRIEF', rest: '—' },
      },
      opposed: {
        option: 'THE TAIL (THE DRIPS)',
        blurb: 'Long after the pour: drips and ripples, quiet and long.',
        short: 'THE TAIL',
        title: 'THE TAIL',
        card: 'Drips fall and ripples spread long after the pour: a quiet, long tail that is easy to cut off by starting the next take too soon.',
        v0: 'DRIPS',
        sub0: 'after the pour',
        v1: 'RIPPLES',
        air: { plus: 'QUIET · LONG', minus: 'QUIET · LONG', rest: '—' },
      },
    },
  },
  before: [
    { title: 'DEFINE THE EVENT FIRST', text: 'Which part does the scene need — the click, the body or the tail? The striking object, the surface, the resonant body and the room all contribute. A pour has an entry, a splash, flow, bubbles and drips. Have the performer repeat the action with similar energy.' },
    { title: 'MARK THE SPLASH WITH NO MIC IN PLACE', text: 'Rehearse the water action with no mic there and mark the splash footprint; then set the stand outside it. Power supplies, the recorder, cables and connectors stay away from the wet area; dry your hands before touching controls; stop if water escapes its containment.' },
    { title: 'A WINDSCREEN IS NOT A WATER BARRIER', text: 'Do not treat a foam windscreen or a basket (a rigid windshield) as waterproof: a splash on one gives a loud thump and can ruin the take. Some rain covers are for between takes only, not while recording. Keep the mic dry — water inside a mic can cause fire or electric shock; if equipment gets wet, stop and follow the maker’s guidance.' },
    { title: 'SAFE SOURCES ONLY', text: 'No heavy drops, explosive charges, glass breaking, blades, hot liquid, fine powder or chemicals are needed. Do not stage falls, and never strike a person. Use non-slip flooring around any water. Never energize wet equipment or improvise electrical waterproofing.' },
  ],
  worked: { impact: 'f04.contact', water: 'f04.side', texture: 'f04.stroke', live: 'f04.contact' },
  live: {
    variant: 'live',
    zone: 'f04.contact',
    typeId: 'scSupercard',
    patterns: [
      { id: 'supercardioid', label: 'supercardioid', typeId: 'scSupercard' },
      { id: 'cardioid', label: 'cardioid', typeId: 'scSupercard' },
    ],
    micNoun: 'A small condenser',
    plan: { u0: -1100, u1: 2900, v0: -2700, v1: 1500 },
    side: { u0: -1100, u1: 2900, v0: -1100, v1: 810 },
    looking: 'The station from above · the wedge on the floor in front of the artist',
    prompt: 'The wedge stays where the artist needs it. Turn or tilt the MIC (AIM), or change its PATTERN, until the wedge sits where the mic rejects the most sound — while the mic still points at the impact.',
    points: [
      { title: 'SMALL, CONTAINED EFFECTS', text: 'Studio: props, surfaces and distance can change between takes. Live: a small, contained effect at a fixed station gets one chance to hit its cue, with the PA and the monitors sounding around it.' },
      { title: 'NO WET EFFECT WITHOUT A PLAN', text: 'Avoid a wet effect in a live stage area unless the venue has approved containment, cleanup and equipment separation.' },
      { title: 'AIM THE REJECTION AT THE WEDGE', text: 'An operator controls the channel. Keep the wedge where the mic rejects sound most, and check the gain before feedback with the operator at show level.' },
      { title: 'ON LOCATION', text: 'Watch for wind, traffic, wet footing and changing levels. Get permission for the site, and keep stands, crew and electronics outside the action and the spray zone. Never go into a road, onto an unstable bank or near active machinery for a closer sound.' },
    ],
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it. When the mic is aimed down at the impact, its rear points up and away. The wedge, on the floor ahead and to one side, sits off that line — closer to the angle where a supercardioid rejects most.',
    shieldNote: 'The artist and the table reflect the wedge’s sound, which a free-field pattern (measured in open air) cannot show. Check at show level with the system operator.',
  },
  studio: {
    id: 'f04.ctx.studio',
    prompt: 'A quiet Foley stage: a small pour into a basin for a close shot. What is a fair first plan?',
    note: 'On a quiet stage there is no wedge to reject: one airborne mic off to the side of the basin, outside the marked splash, aimed at the entry, is a place to begin. Switch back to LIVE for the wedge exercise.',
  },
  pair: {
    variant: 'water',
    label: 'Entry mic + tail and room mic',
    A: { typeId: 'scSupercard', zone: 'f04.side' },
    B: { typeId: 'scSupercard', zone: 'f04.room' },
    learn: [
      'Begin with one mic for each cue. If a second mic is justified, give it a different task: one aimed at the water’s entry, one hearing the body, the room or the drip tail — recorded on its own channel and labeled.',
      'Check each alone, then the sum in mono over the whole action: different arrival times change the attack, and moving water makes any one alignment imperfect. Choosing one of the mics is just as good as combining them.',
    ],
    warn: 'This simplified graph treats the water as one point and both mics as hearing the same sound. Moving water changes the delay as it flows, and the farther mic hears more of the room. Read the notch POSITIONS and treat their depths as a rough guide.',
  },
  practice: { gain: 'f04.prac.gain', second: 'f04.prac.3', mixed: ['f04.mix.1', 'f04.mix.2', 'f04.mix.3'], mixedIntro: 'Three cards from earlier modules, mixed: the attack and the tail, a pattern’s null, and the delay between two mics.' },
  startIntro: 'This lesson is about placing a microphone for a safe impact, a small pour of water and a dry texture. First the sources themselves: where their sounds come from, then real starting setups drawn on the stage, the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
  ref: 'the action',
  otherRef: 'Every starting point here is measured from the action — the impact point, the water’s entry, the middle of the stroke — to the mic’s capsule. No one distance suits every impact, basin and texture: these are our suggested places to begin.',
  reveal: 'Moving closer tends to bring the attack and small drops forward, but the mic may miss the body and may get splashed. Farther away, it hears the source, the room and the tail together, with more room noise. Every table differs, so “it depends on this table” is fair too.',
  tendencies: 'Closer: transients and small drops, less body, more risk from splash and air. Farther: the body, the room and the tail, more room noise. For a soft texture, get enough direct sound above the room before any processing. These are tendencies, so check them by ear.',
  performer: 'the artist',
});
