/**
 * I05d GÜIRO — the pages' words, through the family builder
 * (smallperc/copy.ts). Starting-points voice; no source, brand or model names.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { spCopy } from '../shared/smallperc/copy.ts';
import { P0 } from '../shared/smallperc/geom.ts';

export const GU_COPY: LessonCopy = spCopy({
  noun: 'güiro',
  the: 'the güiro',
  p: 'gui',
  variantKey: 'BUILD',
  variantShort: { gourd: 'gourd', fiberglass: 'fiberglass' },
  subject: { gourd: 'a gourd güiro held across the player’s front, scraped with a wooden scraper', fiberglass: 'a fiberglass güiro held across the player’s front, scraped with a plastic scraper' },
  origin: { gourd: P0, fiberglass: P0 },
  refWords: 'the middle of the scraped area',
  instrument: {
    figureBadge: 'A güiro, held and scraped',
    figureLabel: 'Side view of a güiro seen end-on, its ridges on top, cradled in the player’s left hand, with the thumb and a finger in the holes underneath; a scraper in the right hand rests its tip on the ridges.',
    partsBadge: 'A güiro · tap a part to name it',
    partsLooking: { side: 'Side view · the güiro end-on', top: 'From above · the ridged top' },
    partsIdle: 'A güiro is a hollow, ridged body, and the scraper is swept along the ridges, often both ways. A mic must keep clear of the whole stroke, including the part that runs past each end.',
    variantNotes: {
      gourd: 'GOURD: a natural gourd with a wooden scraper — inspect it for cracks before loud strokes.',
      fiberglass: 'FIBERGLASS: a fiberglass body with a plastic scraper and more than one playing surface — the player may turn the güiro to reach another surface.',
    },
  },
  sound: {
    subject: 'The güiro lengthwise, seen from the audience, drawn large',
    looking: { gourd: 'The güiro lengthwise, drawn large', fiberglass: 'The güiro lengthwise, drawn large' },
    cells: [
      { k: 'SCRAPER', at: ['AT ONE END', 'CROSSING', 'CROSSING', 'PAST THE END'], flex: 1 },
      { k: 'RIDGES', at: ['WAITING', 'CLICK, CLICK…', 'CLICK, CLICK…', 'PASSED'], flex: 1 },
      { k: 'SOUND', at: ['—', 'CLICKS', 'RASP + BODY', 'A RASP'], flex: 1.3 },
    ],
    reveal: 'As the scraper crosses the ridges, each ridge flicks it and makes a tiny click. Many clicks in a row make the rasp, and the hollow body resonates under them. The stroke’s length, pressure and speed shape the sound.',
    after: 'The güiro, the scraper and the stroke shape the sound before any mic does: a short scrape gives a short sound, a long scrape a long one.',
    shapesNotes: ['The pictures show the order of events and where the sound starts, not how loud it is. The ridges are drawn wider apart than on a real güiro.'],
    coupledSubject: 'The güiro lengthwise',
    coupledNote: 'Ask the player for the real phrase — short accents, long strokes and returns — before you move a mic: one short stroke does not show where a long one ends.',
    silentNote: 'This lab never plays a sound and draws no frequency curve: a body’s material does not give it one fixed frequency curve. The pictures show where the sound comes from.',
    pair: {
      title: 'Long or short scrape',
      badge: 'A simplified picture: how many ridges a stroke crosses, not how loud · ridges drawn wider apart',
      looking: 'The güiro lengthwise',
      prompt: 'Drag SWING to move the scraper, then switch SCRAPE. Watch how many ridges each stroke crosses.',
      key: 'SCRAPE',
      rest: 'the scraper at mid-stroke',
      cells: ['SCRAPE', 'RIDGES CROSSED', 'YOU HEAR'],
      together: {
        option: 'A LONG SCRAPE',
        blurb: 'The whole ridged section: many ridges, a long rasp.',
        short: 'LONG',
        title: 'A LONG SCRAPE',
        card: 'A long scrape crosses the whole ridged section and runs past its end, so the sound is long. If you place the mic after hearing only one short stroke, it may miss the end of a long one.',
        v0: 'LONG',
        v1: 'MANY',
        air: { plus: 'A LONG RASP', minus: 'A LONG RASP', rest: 'A LONG RASP' },
      },
      opposed: {
        option: 'A SHORT SCRAPE',
        blurb: 'A short section: few ridges, a short rasp.',
        short: 'SHORT',
        title: 'A SHORT SCRAPE',
        card: 'A short scrape crosses only a few ridges, so it makes a short sound, such as an accent. Short strokes can be quieter, so check that the mic still picks them up.',
        v0: 'SHORT',
        v1: 'FEW',
        air: { plus: 'A SHORT RASP', minus: 'A SHORT RASP', rest: 'A SHORT RASP' },
      },
    },
  },
  setting: {
    kitA11y: 'A percussion station from above: the güiro player, other percussion beside them, a drum kit and an amp upstage, a vocal mic downstage.',
    kitLanding: 'Tap anything around the güiro — or step through ITEM — to see what it means for a güiro mic. There is nothing to answer yet.',
    kitIdle: 'A güiro player stands at the percussion station; cymbals and drums sound nearby, and the player may move between instruments.',
    leftHanded: 'Players hold the güiro in the way that suits their hands. Watch how this player holds it, which hand holds it and how far the whole stroke travels.',
    stageA11y: 'The band on a stage, from above: the percussion station; a floor monitor downstage, facing back toward it; the player’s own wedge, in front of them and angled up at them; and the audience and the PA.',
    studioA11y: 'The band in a studio room, from above: the percussion station, an area mic above it, the room’s walls, no monitors.',
    stageIdle: 'Two floor monitors: one downstage of the station facing back toward it, and the player’s own in front of them, angled up at them. The PA faces the audience.',
    studioIdle: 'No monitors. A main or percussion mic may already carry the güiro — and the room is part of the sound.',
    before: [
      { title: 'MAP THE WHOLE STROKE', text: 'Have the player play the full part. Note which ridges are used, how far the scraper goes past both ends, the return stroke, and how the player and the güiro move. Keep stands, booms and cables outside all of it.' },
      { title: 'THE SCRAPER AND THE GRIP', text: 'Keep the player’s own scraper and grip, because the sound changes with them. Never suggest a harder scraper for a delicate gourd without the player’s agreement.' },
      { title: 'CHECK THE INSTRUMENT', text: 'Inspect a gourd or wooden body for cracks and the scraper for damage. A slipped scraper can hit a capsule — or a hand.' },
    ],
    planTitle: 'At the percussion station',
  },
  placement: {
    workedZone: { gourd: 'gui.body.gourd', fiberglass: 'gui.body.fiberglass' },
    workedAim: 'Aim the mic at the scraped area — the lab counts your aim as on target while the mic points within {tol}° of the middle of that area. Distance, height and angle are separate things to try.',
    reveal: 'A mic that faces more of the ridges hears more rasp. A mic a little lower and level hears more of the hollow body. Either one should still cover the whole stroke. There is no rule that one side is less harsh, so “it depends” is a fair answer too.',
    typeNotes: { smallDynCard: 'A cardioid condenser or another suitable mic can work; move the mic farther back when the stroke travels widely.' },
    note: 'Clearance comes first: stop the player before moving a real mic. Never put the mic across the scraper’s path, and never put it inside a gourd. Watch a PEAK meter during the player’s strongest long scrape.',
    learn: {
      intro: 'What you just did, in words. After our research, roughly 30–60 cm (1–2 ft) from the middle of the scraped area is where we suggest you begin — facing more of the ridges, or a little lower for more body. One general tip for percussion is a gap of about 30 cm or more. Starting points, not rules.',
      separate: 'Distance, height and angle are separate variables: change one at a time, then listen to the player’s full pattern again. Compare the two viewpoints at matched level.',
      clearance: 'Clearance comes first: keep the mic clear of the scraper’s whole travel, past both ends and in both directions, and clear of the holding hand. Keep-clear areas appear as the mic gets close and show roughly where to keep clear. If a move is stopped, they turn red and give the reason.',
      tendencies: 'A closer mic gives more direct rasp but can favor one small section of the stroke. A mic farther back takes in the whole path, with more room and spill. Check each change by ear.',
    },
  },
  context: {
    variant: 'gourd',
    zone: 'gui.body.gourd',
    shield: ['gui.body.gourd'],
    facing: 'the güiro',
    studioPrompt: 'A studio session has no wedge to reject. The decision changes: does the main or percussion mic already carry the güiro?',
    studioNote: 'Listen to the existing main or percussion mics first. Add a spot only when the part needs its own level and the spot hears more güiro than spill. Switch back to LIVE for the monitor exercise.',
    points: [
      { title: 'SHARED OR SPOT', text: 'In a quiet arrangement, a shared percussion area mic may be enough. On a loud stage, try a directional spot mic near a player who stays in one place, if the mic can be close enough for useful direct sound.' },
      { title: 'A PREDICTABLE STATION', text: 'Give the player one fixed place to play, and keep stands clear of the whole stroke and the holding hand. Keep the cable away from the player’s hands and the walking path.' },
      { title: 'THE PATTERN’S NULLS', text: 'A cardioid rejects the most sound from directly behind it. Supercardioids and hypercardioids have a rear lobe, with nulls to each side of it. Place the wedge where the mic’s real pattern rejects most.' },
      { title: 'NOT ENOUGH LEVEL', text: 'Change the instrument, the station, the nearby stage level or the arrangement. Never just add more gain.' },
    ],
  },
  twoMic: {
    variant: 'gourd',
    A: 'gui.body.gourd',
    B: 'gui.ridges.gourd',
    learn: [
      'A common situation: the güiro has its own spot mic, and the main or percussion mic hears the güiro too. The same stroke arrives at the two mics at different times.',
      'Listen to both mics together and in MONO; reposition or rebalance them before you add channels. Stereo is an artistic choice for a larger image, not something a güiro needs.',
    ],
  },
  facing: 'facing the scraped area',
  reference: 'scraped area',
  axis: 'the line to the scraped area',
});
