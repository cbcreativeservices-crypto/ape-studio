/**
 * F03 PROPS AND OBJECT HANDLING — the lesson's pages as DATA. The words come
 * from the owner's lesson (docs/labs/miking/source_text/F03-Props-and-Object-
 * Handling-Miking-Technique.txt, "L<n>" in COMMENTS only) with the
 * corrections of foley_props/SOURCES.md §c applied and logged
 * (CORRECTIONS_LOG.md, Lab 6 · group 1): no institutional wording (F03-C1);
 * "several stations" (F03-C2); the band article replaced as the live support
 * (F03-C3, internal); the unbuilt cross-link dropped (F03-C5).
 *
 * One Foley artist and a PROP as the variant — keys, paper, a door, a chair
 * — plus a LIVE station, on the shared Foley stage (frame F). Every distance
 * a drawing default (O-6). Suggested, possible starting points; no source,
 * brand or model in learner text; fully silent.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { matchedLevels, nullOnPaper, polarityDelay, removeDelay, superNull } from '../shared/bowed/bowedItems.ts';
import { BRAND_REASON, CLEAR_REASON, DOC_REASON, LOUD_REASON, SHOCK_REASON, clearanceDiag, feedbackFoley, foleyGain, foleyRating, hearingDiag, noProvoke, repeatSymptom, shotgunRoom, thumpSymptom, type FoleyWords } from '../shared/foley/foleyItems.ts';
import { liveBooth } from '../shared/foley/stage.ts';
import type { SpExtra } from '../shared/smallperc/family.ts';
import { F03_MODEL, FLOOR } from './geometry.ts';
import { F03_ZONES } from './model.ts';
import { F03_COPY } from './copy.ts';

const W: FoleyWords = { p: 'f03', what: 'prop', loudest: 'the hardest door slam', movement: 'everywhere the hand and the prop move' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the prop',
    goal: 'Get to know a handled prop as a sound source before you choose a microphone. One action, performed in time with the picture, makes several sounds, called events, in several places on the prop.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A prop sound is several events in several places: the grasp, a small contact, the body of the prop resonating, and a final contact. Choose the prop and the action first.',
  },
  sound: {
    title: 'Where a prop’s sounds come from',
    goal: 'See how one action becomes several sounds — a small contact, the body of the prop resonating, and a final contact — and where each starts on the prop.',
    credit: { scenarios: ['f03.snd.1', 'f03.snd.2', 'f03.snd.3'], note: 'Answer the three checks.' },
    takeaway: 'A latch clicks at the edge; a panel resonates over its whole face; keys jingle below the ring. A mic aimed at one place hears that place most — so decide which part carries the scene.',
  },
  setting: {
    title: 'Before any mic',
    goal: 'Know what else reaches a prop mic — hands, breath, clothes, the table and the room — and what to do first: name the events, mark the travel and the pinch zones, use safe props and keep the exits clear.',
    credit: { scenarios: ['f03.set.1', 'f03.set.2', 'f03.set.hear'], note: 'Answer the three checks.' },
    takeaway: 'Name the events, rehearse at real speed, mark the whole travel and the pinch zones, and keep every mic, cable and operator outside them. Use safe props, keep the exits clear and keep the monitoring levels comfortable.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a prop mic by its properties — a quiet condenser for soft detail, a dynamic for a loud prop or heavy stage spill, a shotgun or a small supercardioid — and compare them in the room.',
    credit: { scenarios: ['f03.mic.tube', 'f03.mic.1', 'f03.mic.2', 'f03.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A quiet condenser reveals soft paper sounds and small mechanisms; a dynamic suits a loud prop or a stage with heavy spill; a shotgun’s pickup narrows mostly in the highs. No one mic suits every object, so compare them in the room.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — about 1–1.4 m from the prop, outside its whole travel, covering the whole action — then move closer, aim at the part that sounds, and see what changes.',
    credit: { scenarios: ['f03.place.1', 'f03.place.2', 'f03.place.3', 'f03.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of the travel, inside two different starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'Always mark the swing and the pinch points first. Then cover the whole action from outside the travel. After that, move closer, aim at the part that sounds, and compare. Distance and aim are separate choices.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the prop mic so its rejection faces the wedge at a live station — and know why a quiet Foley stage and a theater with a PA need different first plans.',
    credit: { scenarios: ['f03.ctx.1', 'f03.ctx.2', 'f03.ctx.ring', 'f03.ctx.studio', 'f03.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the four checks.' },
    takeaway: 'On a quiet stage, cover the whole action first, then move closer. Live, use a compact, stable mic at a fixed station, with its rejection facing the wedge, and use a distant room mic with care. Leave ringing out to the system operator.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a close detail mic and a room mic on one prop can blur a sharp, brief sound (a transient) when they are mixed, how the difference in arrival time decides which frequencies cancel (the comb notches), and why the notches shift when the prop moves.',
    credit: { scenarios: ['f03.two.1', 'f03.two.2', 'f03.two.3', 'f03.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Add a room mic to a close detail mic for a reason, not only to have more channels open. Record them separately, then compare each one alone and the sum in mono over the whole action. If the sum sounds worse, start by moving or rebalancing a mic.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'If you hear a click without body, a boomy surface or a noisy stand, check the prop, the performance, the aim and the stand before any processing.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up a prop mic in the right order, choose and justify a setup for a quiet stage and a live station, and say what would justify a second mic.',
    credit: { scenarios: ['f03.prac.order', 'f03.prac.gain', 'f03.prac.setup1', 'f03.prac.setup2', 'f03.prac.3', 'f03.mix.1', 'f03.mix.2', 'f03.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real stage.' },
    takeaway: 'To pass, name the events, keep the travel and pinch zones clear, cover the whole action first, leave headroom for the loudest slam, keep the quietest latch audible, and check any second mic in mono. More than one setup can pass.',
  },
};

/*
 * THE CHECKS. Lesson lines in comments only: f03.snd.* L5, L8 · f03.set.* L5–L8, L49 ·
 * f03.mic.* L30–L31 · f03.place.* L13–L23 · f03.ctx.* L33–L34 · f03.two.* L28 ·
 * f03.prac.* / f03.mix.* L31, L50–L57.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'f03.snd.1',
    page: 'sound',
    prompt: 'A scene needs the sound of a door. Where does that sound start?',
    options: ['In several places: latch, hinge, panel, frame', 'Only at the handle, where the hand holds it', 'In the room, once the door has closed'],
    correct: 'In several places: latch, hinge, panel, frame',
    explain: 'One door sound is several events in several places: the latch releasing, the hinge, the panel resonating, the final contact in the frame. A mic aimed at one place hears that place most.',
    why: {
      'Only at the handle, where the hand holds it': 'The handle is one part of it; the latch, hinge, panel and frame each make their own sound.',
      'In the room, once the door has closed': 'The room carries the sound on, but it starts on the door itself.',
    },
  },
  {
    id: 'f03.snd.2',
    page: 'sound',
    prompt: 'Why might a mic close to the latch hear “a click but no door”?',
    options: ['The panel’s resonance is elsewhere on the door', 'The latch makes no sound until the door shuts', 'Close mics do not hear high, sharp sounds well'],
    correct: 'The panel’s resonance is elsewhere on the door',
    explain: 'The latch is a small, sharp event at the edge; the door’s body is the panel resonating over its whole face. Close to the latch, the click dominates. Move the mic to where it also hears the panel, the frame and the room.',
    why: {
      'The latch makes no sound until the door shuts': 'The latch clicks as it releases and as it catches — that is the click.',
      'Close mics do not hear high, sharp sounds well': 'Close mics hear the click very well. What is missing is the rest of the door.',
    },
  },
  {
    id: 'f03.snd.3',
    page: 'sound',
    prompt: 'The real object from the scene sounds wrong when you mic it. What is a fair first move?',
    options: ['A safe substitute prop that makes the right sound', 'A closer mic, to make the prop sound right', 'EQ on the channel, to make the prop match the picture'],
    correct: 'A safe substitute prop that makes the right sound',
    explain: 'A substitute may match the needed sound better than the object in the scene, if it is safe and controllable. No mic position fixes a prop with the wrong material or rhythm.',
    why: {
      'A closer mic, to make the prop sound right': 'A mic hears the sound the prop makes; it cannot change its material or rhythm.',
      'EQ on the channel, to make the prop match the picture': 'EQ changes the balance of the frequencies, not the prop’s material or rhythm.',
    },
  },
  {
    id: 'f03.set.1',
    page: 'setting',
    prompt: 'Before placing a mic for a door cue, what do you mark?',
    options: ['Its whole swing and the pinch points', 'The handle’s height, to match the stand', 'The spot where it sounds loudest'],
    correct: 'Its whole swing and the pinch points',
    explain: 'Mark the door’s whole travel and its pinch zones — the hinge and the latch edge. The mic, its cable and any operator stay outside them; nothing goes in the swing.',
    why: {
      'The handle’s height, to match the stand': 'Height comes later: first the swing and the pinch points.',
      'The spot where it sounds loudest': 'Loudness can wait. Mark the travel and the pinch zones first.',
    },
  },
  {
    id: 'f03.set.2',
    page: 'setting',
    prompt: 'Can the mic be fastened to the moving door for a closer sound?',
    options: ['No — not without an approved mounting plan', 'Yes — taped tightly, it cannot fall off the door', 'Yes — a small mic is light enough to ride on it'],
    correct: 'No — not without an approved mounting plan',
    explain: 'A mic on a moving door is a collision and pinch risk, and its cable is a trip risk. Mic the door from outside its swing. Never mount a mic on the door without an approved mounting plan.',
    why: {
      'Yes — taped tightly, it cannot fall off the door': 'Tape does not make it safe: the swing, the pinch points and the cable are still risks.',
      'Yes — a small mic is light enough to ride on it': 'Weight is not the problem. The moving door, the pinch points and the cable are the risks.',
    },
  },
  foleyRating(W),
  {
    id: 'f03.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Where does a door’s body — its resonance — come from?',
    options: ['The panel, over its whole face', 'The latch, at the edge of the door', 'The handle, in the artist’s hand'],
    correct: 'The panel, over its whole face',
    explain: 'The panel resonates over its whole face when the latch, the hinge or the closing shakes it; the latch adds a small click at the edge.',
    why: {
      'The latch, at the edge of the door': 'The latch makes the click; the panel makes the body.',
      'The handle, in the artist’s hand': 'The handle starts the action; the panel resonates.',
    },
  },
  shotgunRoom(W, 'microphone'),
  {
    id: 'f03.mic.1',
    page: 'microphone',
    prompt: 'You have a loud prop on a loud stage with lots of spill. What is a fair mic to try?',
    options: ['A dynamic, close and aimed, outside the travel', 'A quiet condenser far back to catch the room', 'An omni, so the whole stage is evenly heard'],
    correct: 'A dynamic, close and aimed, outside the travel',
    explain: 'A dynamic may work when the prop is loud or the stage spill is severe; a quiet condenser suits soft paper sounds and tiny mechanisms. Compare them in the actual space.',
    why: {
      'A quiet condenser far back to catch the room': 'Far back on a loud stage it hears the spill as much as the prop.',
      'An omni, so the whole stage is evenly heard': 'An omni hears the spill from every side — the opposite of what is needed here.',
    },
  },
  {
    id: 'f03.mic.2',
    page: 'microphone',
    prompt: 'One cue has a quiet latch and a forceful door slam, and one gain setting cannot serve both. What is a good plan?',
    options: ['Separate controlled passes or more headroom', 'Ask the artist to close the door gently', 'Set the gain for the latch and accept clipping'],
    correct: 'Separate controlled passes or more headroom',
    explain: 'Record the quiet latch and the forceful slam in separate, controlled passes, or use separate channels with enough headroom. Never ask for unsafe force, and never accept clipping.',
    why: {
      'Ask the artist to close the door gently': 'The scene decides how hard the door closes. Change the recording setup, not the performance.',
      'Set the gain for the latch and accept clipping': 'Clipping cannot be fully undone later. Find headroom or record separate passes.',
    },
  },
  {
    id: 'f03.place.1',
    page: 'placement',
    prompt: 'Where does the first mic go for a door cue?',
    options: ['Outside the swing, covering the whole action', 'Inside the swing, right at the latch', 'On the door itself, as close as the mic can get'],
    correct: 'Outside the swing, covering the whole action',
    explain: 'First cover the complete action from outside the swing or travel. Then move closer and compare: aim once at the handle and latch, and once at the panel or frame.',
    why: {
      'Inside the swing, right at the latch': 'Inside the swing, the door will hit the mic. Stay outside the travel.',
      'On the door itself, as close as the mic can get': 'Never put a mic on a moving door without an approved mounting plan.',
    },
  },
  {
    id: 'f03.place.2',
    page: 'placement',
    prompt: 'You move the mic from covering the whole action to about 45 cm from the latch. What tends to change?',
    options: ['A sharper click, less of the panel and room', 'More of the panel and the room behind it', 'Nothing: the same door sounds the same'],
    correct: 'A sharper click, less of the panel and room',
    explain: 'With the mic closer and aimed at the latch, the click comes forward, and the panel and room drop back. That may suit a close-up; a wide shot may need the object and the room heard together.',
    why: {
      'More of the panel and the room behind it': 'That is what a farther, wider view tends to do.',
      'Nothing: the same door sounds the same': 'Distance and aim change which part of the door the mic hears most.',
    },
  },
  {
    id: 'f03.place.3',
    page: 'placement',
    prompt: 'The artist repeats the same page turn so you can compare takes. What do you change between them?',
    options: ['Only the mic’s aim or distance', 'The paper, the mic and the gain', 'The artist’s speed, to suit the mic'],
    correct: 'Only the mic’s aim or distance',
    explain: 'Keep the paper, the gain and the performance the same, and move only the mic — its aim or its distance, one at a time. Then you know what made the difference.',
    why: {
      'The paper, the mic and the gain': 'Three changes at once hide which one mattered.',
      'The artist’s speed, to suit the mic': 'The performance serves the scene; the mic moves, not the action.',
    },
  },
  {
    id: 'f03.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What stays outside a door’s swing and pinch points?',
    options: ['Mics, cables and any operator', 'Only the mic, not its cable', 'Only the artist’s other hand'],
    correct: 'Mics, cables and any operator',
    explain: 'Every mic, cable and operator stays outside door or furniture travel, and hands stay clear of hinges and pinch points.',
    why: {
      'Only the mic, not its cable': 'A cable in the swing can trip someone or get snagged. It stays out too.',
      'Only the artist’s other hand': 'Hands stay clear of pinch points — and so does all the hardware.',
    },
  },
  {
    id: 'f03.ctx.1',
    page: 'context',
    prompt: 'In a live theater, an artist performs with keys and a door at a prop station, and the audience hears them through the PA. What is a fair first plan?',
    options: ['A compact mic at a fixed station, aimed to reject the wedge', 'A room mic far back, so the props sound natural to the hall', 'Several mics open, one on each prop all the time'],
    correct: 'A compact mic at a fixed station, aimed to reject the wedge',
    explain: 'A compact, stable mic position and a fixed prop station keep the active prop in the mic’s pickup. Aim the rejection at the wedge. A distant room mic also picks up the PA, which leaves less margin before feedback.',
    why: {
      'A room mic far back, so the props sound natural to the hall': 'Far back, it hears the PA and the wedge, so there is less margin before feedback.',
      'Several mics open, one on each prop all the time': 'Each open mic leaves less margin before feedback. Open only the mics the cue needs.',
    },
  },
  superNull('f03.ctx.2', 'context', 'wedge'),
  noProvoke(W, 'context'),
  {
    id: 'f03.ctx.studio',
    page: 'context',
    prompt: 'A quiet Foley stage: a door opened and closed for a medium shot. What is a fair first plan?',
    options: ['The whole action from outside the swing, then a closer look', 'A mic taped to the door’s handle for the closest detail', 'A mic inside the swing, aimed straight at the hinge'],
    correct: 'The whole action from outside the swing, then a closer look',
    explain: 'Cover the complete action from outside the swing first; then move closer, aim at the latch, then at the panel, and compare.',
    why: {
      'A mic taped to the door’s handle for the closest detail': 'Never put a mic on a moving door without an approved mounting plan.',
      'A mic inside the swing, aimed straight at the hinge': 'Inside the swing, the door will hit the mic — and the hinge is a pinch point.',
    },
  },
  {
    id: 'f03.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Why decide which events of an action carry the scene?',
    options: ['A mic aimed at one place hears that place most', 'Only one event of an action ever makes a sound', 'The loudest event is the one to record'],
    correct: 'A mic aimed at one place hears that place most',
    explain: 'One action is several events in several places; the aim decides which come forward. Decide which carry the scene and which would distract.',
    why: {
      'Only one event of an action ever makes a sound': 'An action has several events — grasp, contact, body, final contact.',
      'The loudest event is the one to record': 'The scene decides; the loudest event may distract.',
    },
  },
  {
    id: 'f03.two.1',
    page: 'twoMic',
    prompt: 'A close latch mic and a room mic sound smeared together. Why?',
    options: ['The room mic hears each event later', 'The room mic inverts the door’s polarity', 'The close mic is louder, so the two cancel'],
    correct: 'The room mic hears each event later',
    explain: 'The farther mic hears each event later. When the two mics are summed, some frequencies cancel and the transient blurs. Move or rebalance a mic first, then check polarity at matched levels, as a test.',
    why: {
      'The room mic inverts the door’s polarity': 'Both face the same door; the difference is when the sound arrives.',
      'The close mic is louder, so the two cancel': 'Level alone does not cancel; the arrival-time difference does.',
    },
  },
  polarityDelay('f03.two.2'),
  matchedLevels('f03.two.3'),
  {
    id: 'f03.two.4',
    page: 'twoMic',
    prompt: 'A busy scene used several prop stations at once. How is that different from two mics on one prop?',
    options: ['Each station is its own performance and its own mic', 'It is not: more stations are just more mics on one prop', 'The stations share one mic, so nothing is different'],
    correct: 'Each station is its own performance and its own mic',
    explain: 'With several stations you can cover a busy scene quickly; each one is a separate performance with its own mic channel. Two mics on one prop hear the same action twice, so add a second mic only for a reason.',
    why: {
      'It is not: more stations are just more mics on one prop': 'Each station has its own performer and its own prop. It is not a second mic on the same action.',
      'The stations share one mic, so nothing is different': 'Each station has its own mic, and each one is a separate performance.',
    },
  },
  foleyGain(W),
  {
    id: 'f03.prac.3',
    page: 'practice',
    prompt: 'What would justify a second mic on a prop cue?',
    options: ['A useful second perspective, if the mono sum holds up', 'Two channels give the mix a wider choice', 'The prop needs more level than one mic on its own gives'],
    correct: 'A useful second perspective, if the mono sum holds up',
    explain: 'A close detail mic and a farther mic for the object and the room, recorded on separate channels, can add a useful second perspective, if the pair holds up in mono over the whole action.',
    why: {
      'Two channels give the mix a wider choice': 'More channels also mean more room and noise. Add a mic for a reason.',
      'The prop needs more level than one mic on its own gives': 'Level comes from gain and distance, not a second mic.',
    },
  },
  {
    id: 'f03.mix.1',
    page: 'practice',
    prompt: 'Same door, same distance: one mic aimed at the latch, one at the panel. Why might they differ?',
    options: ['Each aims at a different sounding part', 'The panel mic is farther from the room', 'They cannot: the distance is the same'],
    correct: 'Each aims at a different sounding part',
    explain: 'Same distance, different aim: one hears the latch’s click most, the other the panel’s resonance. Aim and distance are separate choices.',
    why: {
      'The panel mic is farther from the room': 'Both are in the same room; the aim decides which part comes forward.',
      'They cannot: the distance is the same': 'Distance is one variable; the aim is another.',
    },
  },
  nullOnPaper('f03.mix.2', 'wedge'),
  removeDelay('f03.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'f03.sym.click',
    observation: 'A tiny click with no body behind it',
    firstChecks: 'Move from the latch or contact point toward a view of the panel, the frame and the room; compare the performance and the actual prop.',
    options: ['Move toward the panel and frame; check the prop', 'Boost the low end until the click has a body', 'Move the mic even closer to the latch to catch more'],
    correct: 'Move toward the panel and frame; check the prop',
    explain: 'Close to a latch, the click dominates. A mic position that also hears the panel, the frame and the room brings in the object’s body. The prop itself may need to change.',
    why: {
      'Boost the low end until the click has a body': 'EQ cannot add a body the mic does not hear.',
      'Move the mic even closer to the latch to catch more': 'Closer makes the click even more dominant.',
    },
  },
  {
    id: 'f03.sym.boom',
    observation: 'A boomy slam or a harsh ring',
    firstChecks: 'Is the mic facing one resonant surface? Adjust the angle, the distance or the force, keeping the timing.',
    options: ['The mic’s angle and distance, and the action’s force', 'A steep cut on the channel to remove the ring', 'A heavier door on the stand, so it rings a little less'],
    correct: 'The mic’s angle and distance, and the action’s force',
    explain: 'A mic facing one resonant surface hears its ring most. Change the mic’s angle or distance first. If the scene allows it, change the force of the action too, but keep the timing the same.',
    why: {
      'A steep cut on the channel to remove the ring': 'A cut also changes the wanted sound. Change the mic’s angle or distance first.',
      'A heavier door on the stand, so it rings a little less': 'A different prop may ring differently — but the aim is the first thing to check.',
    },
  },
  {
    id: 'f03.sym.soft',
    observation: 'Soft handling detail is missing',
    firstChecks: 'Quiet the room and the stand, move toward the active source within safe clearance, then confirm self-noise and gain.',
    options: ['Quiet the room, move closer but stay clear, check noise', 'Turn the gain up on the channel until the detail appears', 'Ask the artist to handle the prop a little harder'],
    correct: 'Quiet the room, move closer but stay clear, check noise',
    explain: 'Soft detail needs a quiet room and a quiet chain: reduce the noise, move toward the source but stay outside the travel, then check the mic’s self-noise and the gain.',
    why: {
      'Turn the gain up on the channel until the detail appears': 'Gain lifts the room noise with the detail.',
      'Ask the artist to handle the prop a little harder': 'The scene decides how the prop is handled. Change the recording setup instead.',
    },
  },
  thumpSymptom(W),
  feedbackFoley(W),
  repeatSymptom(W),
];

const orderTasks: OrderTask[] = [
  {
    id: 'f03.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a prop setup in the order you would do them.',
    steps: [
      { text: 'Name the action’s events and the shot', early: 'Start with what the scene needs.' },
      { text: 'Secure the prop; rehearse; mark the travel and pinch zones', early: 'Know the travel before anything is placed.' },
      { text: 'Choose a mic for this prop and stage, with a shock mount', early: 'Choose once the events and the travel are known.' },
      { text: 'Place the mic outside the travel, covering the whole action', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs; then switch phantom on if the mic needs it', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set gain on the quietest handling and the loudest slam', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Move closer, aim at the part that sounds, and compare', early: 'Compare only once the whole action is covered and the level is safe.' },
    ],
    explain: 'A sensible order. Phantom: mute the outputs and lower the monitoring before switching it, and follow the mic’s manual. Gain: watch the peaks — a slow meter under-reads a brief slam, which can clip before the meter shows it.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'f03.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A quiet Foley stage, a medium shot: a door opened, walked through and closed. Phantom power available.',
    setups: [
      { id: 'a', label: 'One mic about 1.2 m out, outside the swing, covering the whole action', ok: true, power: 'phantom', feedback: 'A suggested starting point: cover the whole door action, then compare a closer position.' },
      { id: 'b', label: 'A close detail mic at the latch plus a room mic, on separate channels', ok: true, power: 'phantom', feedback: 'This is a sensible pair. Check each mic alone, then the sum in mono, over the whole action.' },
      { id: 'c', label: 'A mic taped to the door’s face', ok: false, power: 'phantom', feedback: 'Never put a mic on a moving door without an approved mounting plan.' },
      { id: 'd', label: 'A stand inside the swing, aimed at the hinge', ok: false, power: 'phantom', feedback: 'Inside the swing, beside a pinch point. Stay outside the travel.' },
      { id: 'e', label: 'A mic across the doorway the artist walks through', ok: false, power: 'phantom', feedback: 'That blocks the way through and the exit. Keep the path clear.' },
    ],
    reasons: [DOC_REASON('the prop’s sounding part'), CLEAR_REASON('the swing, the pinch points and the travel'), { id: 'r.power', label: 'The channel gives the condenser the phantom power it needs', role: 'required', feedback: 'Say how the mic is powered: these condensers need phantom power.' }, SHOCK_REASON, BRAND_REASON, LOUD_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: the whole action covered from outside the travel, the pinch points clear, and the power the mic needs.',
  },
  {
    id: 'f03.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A live theater: keys and a drawer performed at a station beside the stage, through the PA, a wedge in front.',
    setups: [
      { id: 'a', label: 'A small supercardioid close at the station, its rejection facing the wedge', ok: true, power: 'phantom', feedback: 'A suggested starting point for live: compact, stable, aimed — check at show level.' },
      { id: 'b', label: 'A dynamic close at the station, the wedge behind it', ok: true, power: 'none', feedback: 'A fair choice for a live show where spill is heavy. Check that the wedge sits where the mic’s real pattern rejects most.' },
      { id: 'c', label: 'A room mic far back to make the props sound natural', ok: false, power: 'phantom', feedback: 'Far back, it picks up the PA and takes away feedback margin.' },
      { id: 'd', label: 'Push the gain until it rings, then back it off', ok: false, power: 'phantom', feedback: 'Never raise the gain to the point where it rings. Check it with the operator, and stop short of any ring.' },
      { id: 'e', label: 'A mic in the drawer’s travel, for the closest sound', ok: false, power: 'phantom', feedback: 'The drawer hits it. Stay outside the travel.' },
    ],
    reasons: [DOC_REASON('the prop’s sounding part'), CLEAR_REASON('the hand’s and the drawer’s travel'), { id: 'r.null', label: 'The pattern’s rejection faces the wedge', role: 'required', feedback: 'Say which part of the mic’s pattern faces the wedge.' }, { id: 'r.op', label: 'The gain is checked with the operator at show level', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, { id: 'r.ring', label: 'The gain is set at the edge of feedback, then backed off', role: 'wrong', feedback: 'Not during the cue. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.' }],
    explain: 'Two setups pass. What counts is the reasoning: a compact, stable mic at a fixed station, its rejection facing the wedge, the travel clear, and gain checked with the operator — never by making it ring.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you go through the events: where does a door’s sound start?', options: ['Only at the handle', 'In several places on the door', 'In the room'], after: 'Now go EVENT by EVENT (or PLAY ONCE) and watch the hand, the contact, the body and the final contact.' },
  microphone: { prompt: 'Before you move anything: where will the supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from covering the whole action to about 45 cm from the latch. What changes?', options: ['A sharper click', 'More room', 'It depends on this door'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge is on the floor in front of the artist. Where does a supercardioid aimed at the keys reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is the first decision for a prop cue?',
    options: ['The prop and the action that make the sound', 'The one mic model that suits all props', 'The distance that suits this particular room'],
    correct: 'The prop and the action that make the sound',
    explain: 'Choose the prop and the action before the microphone: a mic cannot fix a prop with the wrong material or rhythm.',
    why: {
      'The one mic model that suits all props': 'No one mic suits every object, and the prop comes first.',
      'The distance that suits this particular room': 'Distance comes after the prop and the action.',
    },
  },
  {
    id: 'q.2',
    covers: 'sound',
    prompt: 'A mic close to a door’s latch tends to hear…',
    options: ['A sharp click, little of the panel', 'The panel’s resonance most of all', 'The whole door and the room evenly'],
    correct: 'A sharp click, little of the panel',
    explain: 'With the mic close and aimed at the latch, the click dominates, and little of the panel or the room comes through.',
    why: {
      'The panel’s resonance most of all': 'The panel resonates over its face, away from the latch.',
      'The whole door and the room evenly': 'That is a farther, wider view.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'Why name each event of an action before placing a mic?',
    options: ['Each starts in its own place on the prop', 'Each event needs a mic of its own', 'Only one of them reaches the mic'],
    correct: 'Each starts in its own place on the prop',
    explain: 'A grasp, a contact, a resonance and a final contact each start somewhere on the prop. Naming them tells you where to aim — and which would distract.',
    why: {
      'Each event needs a mic of its own': 'One mic can cover several events; naming them decides the aim.',
      'Only one of them reaches the mic': 'All of them reach it; the aim decides which come forward.',
    },
  },
  {
    id: 'q.4',
    covers: 'setting',
    prompt: 'You want a closer door sound. Where can the mic go?',
    options: ['Outside the swing, aimed at the latch', 'Taped to the door’s face, near the latch', 'On a stand just inside the swing, by the hinge'],
    correct: 'Outside the swing, aimed at the latch',
    explain: 'A mic on a moving door is a collision, pinch and trip risk. Never mount one there without an approved mounting plan. Mic the door from outside its swing, aimed at the part you want.',
    why: {
      'Taped to the door’s face, near the latch': 'A mic and its cable riding a moving door are a collision, pinch and trip risk. Never do this without an approved mounting plan.',
      'On a stand just inside the swing, by the hinge': 'Inside the swing, the door will hit the mic, and the hinge is a pinch point. Stay outside the travel.',
    },
  },
  clearanceDiag(W),
  hearingDiag(W),
];

const BOOTH = liveBooth(FLOOR.live);
const wedges: Wedge[] = [
  {
    id: 'wedge',
    label: 'a wedge on the floor in front of the artist, facing back at them',
    short: 'WEDGE',
    p: BOOTH.wedge.p,
    lift: 150,
    faces: BOOTH.wedge.faces,
    note: 'On the floor in front of the artist and off to their right, facing back at them: below and behind a mic aimed at the keys.',
    prov: { kind: 'illustrative', reason: 'a typical station layout; the wedge’s place is a drawing default' },
  },
];

const SP: SpExtra = {
  strikeTitle: 'Action to sound',
  plan: { box: F03_MODEL.views.top!, things: [] },
  close: { side: { u0: -900, u1: 2700, v0: -1900, v1: 1060 }, top: { u0: -900, u1: 800, v0: -900, v1: 900 } },
};

export const F03_LESSON: Lesson & { sp: SpExtra } = {
  id: 'F03',
  labId: 'field',
  title: 'Props and Object Handling',
  subtitle: 'Keys, paper, a door, a chair: the whole action first, from outside its path, then the part that makes the sound',
  noun: { one: 'prop', many: 'props', subject: 'handled props' },
  model: F03_MODEL,
  micTypeIds: ['shotgunShort', 'scSupercard', 'smallDynCard', 'ldcRoom'],
  zones: F03_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Foley props are everyday objects a performer handles in time with the picture — keys, paper, doors, drawers, furniture. Each production decides where Foley ends and sound effects begin.', src: 'OUP-MW' },
    { title: 'SEVERAL SOUNDS IN ONE', text: 'One “door sound” is a grasp, a latch, a hinge, a panel and a final contact — each in its own place on the prop.', src: 'LESSON-F03' },
    { title: 'THE PROP FIRST', text: 'A safe substitute may match the needed sound better than the object in the scene. No mic can fix the wrong material or rhythm.', src: 'ASE-CROSS' },
    { title: 'THE TRAVEL', text: 'The travel is all the space the action moves through: a hand’s arc, a door’s swing and its pinch points, a drawer’s or a chair’s path. Every mic, cable and operator stays outside all of it.', src: 'LESSON-F03' },
  ],
  sound: {
    stages: [
      { title: 'The hand moves it', text: 'The hand grasps and moves the prop, in time with the picture: the start of the action.' },
      { title: 'A small contact', text: 'A small, sharp event in one place on the prop.', byVariant: { keys: 'Key strikes key below the ring: small, bright metal clicks.', live: 'Key strikes key below the ring: small, bright metal clicks.', paper: 'The sheet bends and rubs against the table: friction and a crisp crackle.', door: 'The lever turns and the latch releases at the door’s edge: a small, sharp click.', chair: 'A leg scrapes on the floor as the chair is dragged: the sound starts at the floor.' } },
      { title: 'The body resonates', text: 'The larger part of the prop answers.', byVariant: { keys: 'The key ring and the keys keep ringing together, and the sound spreads out around the hand.', live: 'The key ring and the keys keep ringing together, and the sound spreads out around the hand.', paper: 'The table under the sheet resonates as the paper rubs it, so the table can be part of the sound.', door: 'The latch, the hinge and the closing shake the panel: it resonates over its whole face, away from the latch.', chair: 'The chair’s frame rattles above the legs, so the sound comes from the chair too, not only from the floor.' } },
      { title: 'The final contact and the room', text: 'A final contact — the key in the lock, the sheet set down, the door into its frame, the chair set down — and the room carries it on.' },
    ],
    attack: 'The small contacts are sharp and brief: a latch, a jingle, a leg’s knock. A close, aimed mic tends to hear more of them — and of the hands.',
    body: 'The body — a panel, a table, a chair’s frame — rings on after the contact. A farther mic tends to hear the object’s parts and the room together.',
    head: { diameterMm: 0, rods: 0, label: 'the prop', strikeSrc: 'LESSON-F03' },
  },
  setting: {
    items: [
      { id: 'travel', label: 'the hand’s arc, the swing and the travel', short: 'THE TRAVEL', note: 'A door’s swing, its pinch points, a drawer’s or a chair’s travel: every mic, cable and operator stays outside.', prov: { kind: 'illustrative', reason: 'F03 L49' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'hands', label: 'hands, breath and clothes', short: 'THE PERFORMER', note: 'Fingers and breath make noise close to a prop: aim at the part that sounds, not at the performer.', prov: { kind: 'illustrative', reason: 'F03 L14, L17' }, tag: 'SPILL', scene: 'all' },
      { id: 'table', label: 'the table and the floor', short: 'TABLE · FLOOR', note: 'A table can resonate when a prop is set down on it, and the vibration can reach the mic stand. It may be part of the sound, or a noise to check.', prov: { kind: 'illustrative', reason: 'F03 L14, L23' }, tag: 'THE SOURCE', scene: 'all' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'Some distance keeps the room’s natural space in the sound — and brings its noise.', prov: { kind: 'illustrative', reason: 'OUP-MW' }, tag: 'ROOM SOUND', scene: 'studio' },
      { id: 'pa', label: 'the PA and the wedge', short: 'PA · WEDGE', note: 'Live, a distant room mic also picks up the PA, which leaves less margin before feedback; a compact mic at a fixed station works better.', prov: { kind: 'illustrative', reason: 'S-3REASONS, S-LIVE' }, tag: 'FEEDBACK PATH', scene: 'stage' },
    ],
    stage: 'LIVE: a compact, stable mic at a fixed prop station, its rejection facing the wedge, the gain checked with the operator — never by making it ring.',
    studio: 'STUDIO: cover the whole action first from outside the travel, then move closer and aim at the part that sounds. Add a room mic only for a reason.',
  },
  diagnostic,
  practice: {
    task: 'Choose a prop setup for a quiet Foley stage and for a live station, compare a mic that covers the whole action with a closer one aimed at a detail, and explain what would justify a second mic. With a real performer and their agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'cue', label: 'Prop, action and the shot', kind: 'text' },
      { id: 'events', label: 'The audible events, in order', kind: 'text' },
      { id: 'mic', label: 'Mic type and pattern', kind: 'choice', choices: ['short shotgun', 'small supercardioid', 'small dynamic', 'large condenser (room)', 'other'] },
      { id: 'pos', label: 'Capsule distance to the sounding part (nearest and farthest); aim', kind: 'text' },
      { id: 'clear', label: 'Travel, pinch zones and cables checked', kind: 'text' },
      { id: 'notes', label: 'What you heard: click, body, room (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'Every prop’s size (a 30 mm key ring with 55 mm keys, an A4 sheet, an 800 × 2000 mm door with its handle 1 m up, a 450 mm chair) and the table — drawing defaults; no source gives one.', dims: [] },
    { text: 'Every distance to a prop (about 1–1.4 m for the whole action, 35–55 cm for the detail, 2.2–2.8 m for the room, 0.6–1 m for the panel) — drawing defaults (O-6).', dims: [] },
    { text: 'The keep-outs — the hand’s arc, the door’s swing (its leaf’s width) and pinch points, the chair’s path — drawing defaults.', dims: [] },
    { text: 'The live station, the PA and the wedge, and the artist’s figure — drawing defaults.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — possible starting points and ideas to consider, not rules. For props, no single distance is established, so these are our own suggested places to begin. Every prop, performer and room is different: move the mic, experiment, and trust your ears and the room. Experimentation is encouraged. The lab is silent and draws a simplified picture: the artist in a typical pose, the travel and pinch points as areas to keep clear, mic patterns and the two-mic comb filter as textbook shapes. Distances are measured from the prop’s sounding part to the mic’s capsule. Those under 1 m are rounded to about 5 mm, and longer ones to bigger steps. From 3 m up, the value in parentheses is in feet, not inches. Place real mics with the performer stopped, and only with their agreement.',
  copy: F03_COPY,
  sp: SP,
};
