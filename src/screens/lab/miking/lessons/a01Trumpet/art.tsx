/**
 * A01 TRUMPET AND FLUGELHORN — the look (charter §2 layer 3), drawn only
 * from the shared brass family: the horn and its standing player, projected
 * from the same poses the collisions and the zones use. Its own HOW IT
 * SOUNDS and WHERE IT SITS pages, and ORIENT's portrait of both horns.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { partIn } from '../shared/bowed/bowedModel.ts';
import { brassHitTest, brassLabels, makeBrassInstrument, makeBrassPortrait } from '../shared/brass/BrassArt';
import { makeBrassSoundPage } from '../shared/brass/BrassSoundPage';
import { makeBrassSettingPage } from '../shared/brass/BrassSettingPage';
import { A01_PLAN } from './plan.ts';
import { A01_MODEL, FH, TP } from './geometry.ts';

const POSES = { trumpet: TP, flugelhorn: FH };
const pose = (v: string) => (v === 'flugelhorn' ? FH : TP);

export const A01_ART: LessonArt = {
  Instrument: makeBrassInstrument(POSES, 'trumpet'),
  labels: (view, variant) => brassLabels(pose(variant), view),
  hitTest: (view, variant, u, v, tol) => {
    const id = brassHitTest(pose(variant), view, u, v, tol);
    return id ? partIn(A01_MODEL, id, variant) : null;
  },
  labelsYieldToMic: true,
  figure: makeBrassPortrait(
    [
      {
        P: TP,
        title: 'TRUMPET',
        labels: [
          { id: 'bell', text: 'BELL', at: (P) => P.H({ x: -40, y: -P.spec.bell.mm / 2 + 4, z: 0 }), du: 30, dv: -95 },
          { id: 'valves', text: 'VALVES', at: (P) => P.valves[1].button, du: 0, dv: -80 },
          { id: 'lead', text: 'LEADPIPE', short: 'LEAD', at: (P) => P.tubes.find((t) => t.id === 'leadpipe')!.pts[0], du: 60, dv: -95 },
          { id: 'mp', text: 'MOUTHPIECE', short: 'MOUTHPC', at: (P) => P.mouthpiece.cup, du: -20, dv: 175, align: 'left' },
          { id: 'tune', text: 'TUNING SLIDE', short: 'TUNING', at: (P) => P.tubes.find((t) => t.id === 'mainSlide')!.pts[7], du: 40, dv: 110 },
          { id: 'v3', text: 'VALVE SLIDES', short: 'SLIDES', at: (P) => P.tubes.find((t) => t.id === 'slide3')!.pts[2], du: -40, dv: 110 },
        ],
      },
      {
        P: FH,
        title: 'FLUGELHORN',
        labels: [
          { id: 'bell', text: 'WIDER BELL', short: 'BELL', at: (P) => P.H({ x: -40, y: -P.spec.bell.mm / 2 + 4, z: 0 }), du: 40, dv: -100 },
          { id: 'valves', text: 'VALVES', at: (P) => P.valves[1].button, du: -10, dv: -80 },
          { id: 'mp', text: 'MOUTHPIECE', short: 'MOUTHPC', at: (P) => P.mouthpiece.cup, du: -20, dv: 175, align: 'left' },
          { id: 'cone', text: 'CONICAL TUBE', short: 'CONICAL', at: (P) => P.H({ x: -P.spec.flare.mm * 0.6, y: 6, z: -20 }), du: 40, dv: 120 },
        ],
      },
    ],
    'A trumpet above and a flugelhorn below, each seen from the front and to the side so the bell’s opening shows: the bell, the three valves with their buttons, the leadpipe and mouthpiece, the tuning and valve slides. The flugelhorn’s bell is wider and its tube widens more gradually.',
  ),
  pages: {
    sound: makeBrassSoundPage({
      poses: POSES,
      fallback: 'trumpet',
      bands: {
        trumpet: {
          low: 'At low frequencies the trumpet spreads its sound nearly all around — even toward the player’s back.',
          mid: 'At middle frequencies, more of the sound goes forward, and less spreads to the sides and behind.',
          high: 'From about 1 kHz up, the sound gathers forward along the bell’s axis, more so as the frequency rises — evenly around the axis, and much the same whether the player is loud or soft.',
        },
        flugelhorn: {
          low: 'At low frequencies a flugelhorn spreads its sound nearly all around, like every brass bell.',
          mid: 'At middle frequencies, more of the sound starts to go forward.',
          high: 'At high frequencies the sound beams forward along the bell’s axis. The flugelhorn’s larger bell starts to narrow the beam at a slightly lower frequency than a trumpet’s does. That is a general trend for brass bells, not an exact rule.',
        },
      },
      mutes: {
        trumpet: {
          straight: 'A cone held in the bell by cork strips. The sound is thinner, more nasal and quieter, and the mute reaches a few centimeters past the rim.',
          cup: 'A straight mute with a cup facing back at the bell: darker and softer — and the cup sticks out past the bell’s rim.',
          harmon: 'A bulb sealed in the bell with a stem through it: a buzzy, focused tone that comes out of the stem and its cup, which become the sound’s new source.',
          plunger: 'A rubber cup the left hand moves in front of the bell, opening and closing for the “wah”. The hand and the cup move all the time: keep everything out of their way.',
        },
        flugelhorn: {
          straight: 'A flugelhorn straight mute, if the part asks for one: quieter and thinner, and it reaches past the rim. Many flugelhorn parts are played open.',
          cup: 'A cup mute made for the flugelhorn’s wider bell: darker and softer, reaching past the rim.',
          plunger: 'A plunger or a hand over the bell, if the part asks: it moves in front of the bell all the time.',
        },
      },
      tubeNote: {
        trumpet: 'The trumpet’s tube is about 1.5 m long, unwound; the valves add loops to it. The loop lengths here are the ideal ones — a real horn’s slides are set by the player’s ear.',
        flugelhorn: 'The flugelhorn works the same way: three valves, each adding a loop. Its tube widens gradually along most of its length, which is part of why it sounds rounder.',
      },
      silentNote: 'This lab never plays a sound and draws no frequency curve for the horn: how a real trumpet or flugelhorn sounds depends on the horn, the mouthpiece, the player and the room. The pictures show where the sound comes from and where it goes.',
      reveal: 'The lips are the source, but the tube decides the note: the standing wave in the air column keeps the lips buzzing in step with it. And the bell decides where the sound goes.',
    }),
    setting: makeBrassSettingPage({
      ...A01_PLAN,
      nearA11y: 'A trumpet player from above, the bell pointing right toward the audience: a music stand to the player’s left, a second trumpet and a trombone to the player’s right, a singer at a mic in front and to the player’s left, the drum kit behind.',
      wideA11y: { stage: 'The player on a stage, from above: the player’s wedge in front, another wedge for the singer, the audience below.', studio: 'The player in a studio room, from above, with a main pair in front of the section; beside each player a headphone mixer on its stand, each wired back to the control room at the room’s edge.' },
      nearLanding: 'Tap anything around the player — or step through ITEM — to see what it means for a trumpet mic. There is nothing to answer yet.',
      nearIdle: 'The bell points out toward the audience — and wherever the player turns. The valve hands work all the time. The other horns, the singer and the drums are neighbors a trumpet mic will hear — and the bell can blast the people near it.',
      stageIdle: 'Two floor monitors: the player’s own wedge in front, and the singer’s. Monitors, the PA and a loud band all reach a trumpet mic.',
      studioIdle: 'No monitors on the floor: each player hears the band on headphones, from a personal mixer beside them. The room and, when the trumpet plays in a section, a main pair are part of the picture now.',
      before: [
        { title: 'ASK THE PLAYER FIRST', text: 'Hear the actual part: quiet lyrical notes, the strongest high attacks, falls (the pitch slides down at the end of a note) and shakes (a fast wobble between two notes), and every mute change. Watch how far the bell moves, and whether the player turns toward the band or a conductor. Hear the horn from where the audience would — the player hears it from behind the bell, which is different.' },
        { title: 'WORK WITH THE HORN AS IT IS', text: 'The horn is the player’s. Nothing may clamp to the bell or touch its finish without their agreement and a clip made for it. Nothing may touch the valves or the slides, or sit in the mute’s path. The player puts mutes in and takes them out.' },
        { title: 'ONE HORN HERE', text: 'This lesson covers one trumpet. Miking a whole horn section — several horns sharing mics, their spacing and their blend — is a topic of its own, in the Horn Sections lesson. Here, when other horns play, hear the section first and treat this mic as a spot mic.' },
      ],
      hearing: 'Protect your hearing during soundcheck and on loud stages. NIOSH advises no more than 85 dBA averaged over 8 hours a day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — a mic’s maximum SPL rating and the input meter say nothing about the risk to your hearing. A trumpet can be very loud close to its bell: keep the bell from firing at anyone’s ear, and use hearing protection where it is loud.',
    }),
  },
  stepCounts: { sound: 5 },
};
