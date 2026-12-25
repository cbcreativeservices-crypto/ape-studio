/**
 * F12 SOUND LEVEL AND ENVIRONMENTAL NOISE — the shared pages' words for a
 * survey site: the "instrument" is the site, distances are read from the
 * road's edge or the facade, and the mic is a complete sound level meter on
 * a tripod. Starting-points voice; no sources or brands on screen.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';

export const F12_COPY: Partial<LessonCopy> = {
  variantKey: 'SITE',
  variantShort: { site: 'a house by a road' },
  sceneSubject: { site: 'a house by a road, with a lawn between' },
  viewTag: { side: 'SECTION', top: 'SITE PLAN' },
  axes: {
    x: { plus: 'toward the road', minus: 'toward the house', label: 'ACROSS THE LAWN', blurb: 'Toward the road or back toward the house.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down: the method names the height above the ground.' },
    z: { plus: 'along the facade, toward the lawn', minus: 'along the facade, toward its far end', label: 'ALONG', blurb: 'Along the facade and the road.' },
  },
  instrument: {
    figureBadge: 'The meter on its tripod',
    figureLabel: 'A sound level meter on a tripod, its windscreen on.',
    partsBadge: 'Tap a part of the site to name it',
    partsLooking: { side: 'Cut-away side view · the road on the right', top: 'Site plan · the road on the right' },
    partsIdle: 'Tap the house, its facade, the air unit, the road or the power line to see what each one means for the meter.',
    variantNotes: {},
  },
  placement: {
    workedZone: { site: 'sl.open' },
    workedLine: 'This starting point also sets the meter’s height above the ground.',
    workedAim: 'Point the meter the way its data sheet says: a free-field meter points toward the road.',
    workedClear: 'On the property side, clear of the road, the house and anyone’s path; the tripod stable, the cable secured.',
    blocked: { site: 'Keep the meter and its tripod clear of the house, the air unit and the road.' },
    reveal: 'The meter receives something different at each position. In the open spot, it receives the traffic. At 2 m from the facade, it receives the traffic and its reflection. At the wall, that reflection arrives close behind the direct sound.',
    typeNotes: { slm: 'The complete meter, its windscreen on, aimed the way its data sheet says.' },
    note: 'Return to the same spot, height and aim for a before-and-after comparison, and log what changed.',
    availableLead: 'Starting points for the meter here',
    learn: {
      intro: 'After our research, each blue zone is a place we suggest you begin, measured from the road’s edge or the facade. Your question and your method name the real receivers.',
      separate: 'Height, distance from the road and being close to the facade are three separate things: change one at a time, and write each one down.',
      clearance: 'Safety first: use authorized positions, stay away from the road and electrical hazards, and never let the tripod become a hazard to the public.',
      tendencies: 'What we say about a position is a tendency, never a promise, so check it against the method.',
    },
  },
  practice: {
    gain: 'sl.prac.gain',
    second: 'sl.prac.3',
    mixed: ['sl.mix.1', 'sl.mix.2', 'sl.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reading at a wall, a window that is too short, and a complete entry on the sheet.',
  },
  words: {
    instrument: 'site',
    player: 'the people on site',
    reference: 'reference',
    inside: 'inside the house',
    outside: 'on the lawn',
    axis: 'the road’s direction',
    facing: 'facing the road',
    shield: 'house in path',
    mountStand: 'Mount: a stable tripod, the cable secured, no hazard to the public',
    mountClip: 'Mount: a stable tripod',
    sheet: 'Use this sheet at a real site only when you have permission to be there and every position is safe to reach. Write down what you measured and what you can honestly call it.',
    viewSide: 'Section,',
    viewTop: 'Site plan,',
  },
};
