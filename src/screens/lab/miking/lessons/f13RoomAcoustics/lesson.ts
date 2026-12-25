/**
 * F13 ROOM ACOUSTICS AND REVERBERATION — the lesson as DATA (Miking Lab 6;
 * Lab 6 group 4, branch lab6-g4). Words from the owner's lesson
 * (docs/labs/miking/source_text/F13-Room-Acoustics-and-Reverberation-Miking-
 * Technique.txt; "L<n>" in comments only); research in
 * docs/labs/miking/room_acoustics/; corrections in CORRECTIONS_LOG.md.
 *
 * Owner rulings: suggested starting points; no source, brand or standard
 * number on screen (D-6B-3: "the method you use"); a model decay curve
 * labelled "a simplified example, not a measurement" (D-6B-2); safety exact
 * in plain words (no explosive or firearm-like sources; never drive a source
 * louder to force a result; the measurement mic never routed to the PA;
 * flown systems for qualified crew). FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, Prediction, SetupReason, SetupTask, SourcePageId, Symptom } from '../../engine/model/types.ts';
import { ROOM_SHEET } from '../shared/measure/logSheet.ts';
import { F13_MODEL } from './geometry.ts';
import { F13_ZONES } from './model.ts';
import { F13_COPY } from './copy.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the room test',
    goal: 'Get to know a room-acoustics test before you look at any numbers: the room and its state (doors, curtains, people), a test source at a performer position, and the seats where the measurement mics (the receivers) go.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A room test pairs one source position with one receiver position, in one room state. Move either, or change the state, and the result changes.',
  },
  sound: {
    title: 'How a room answers',
    goal: 'See how a room answers a sound at three seats — the direct sound, the first reflections off each surface, then the decay.',
    credit: { scenarios: ['ra.snd.1', 'ra.snd.2', 'ra.snd.3'], note: 'Answer the three checks on how the room answers.' },
    takeaway: 'Direct, early, late: every seat hears its own mix of them. The decay is the late part sinking into the room’s noise floor.',
  },
  setting: {
    title: 'Before any test',
    goal: 'Decide what the test must answer, note the room’s state, choose the source and plan for safety before anything plays.',
    credit: { scenarios: ['ra.set.1', 'ra.set.2', 'ra.set.3'], note: 'Answer the three checks.' },
    takeaway: 'Decide whether you are testing the room only or system + room, and label the result that way. Log the room’s state and its noise first. Never use explosive or firearm-like sources, keep the levels modest, and never route the mic into the PA.',
  },
  microphone: {
    title: 'The test chain',
    goal: 'Build a room test link by link — the signal, the source, the receiver, the processing — for the room itself or for the installed system, and see what is refused and why.',
    credit: { scenarios: ['ra.mic.1', 'ra.mic.2', 'ra.mic.3', 'ra.rec.1'], interactive: 'chainBuilt', note: 'Build a chain that fits its question, and answer the four checks (one goes back to the page How a room answers).' },
    takeaway: 'Use a controlled sweep or interrupted noise. Play it from a source with a known output to test the room, or from the actual PA to test the system. Use an omni measurement mic, and turn every automatic process off.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and place the receiver yourself — a seat mid-audience, near the back, near a side wall — at a seated ear height, and see what each one stands for.',
    credit: { scenarios: ['ra.place.1', 'ra.place.2', 'ra.place.3', 'ra.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of everything, at two different suggested seats, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Choose seats that differ in distance and in their nearest walls, and mark each one for a second pass. Move only the receiver between runs.',
  },
  context: {
    title: 'Where the receivers go',
    goal: 'Choose a set of receiver positions that can describe the room — never one center-of-room reading — and see what a studio, a hall and an installed PA each call for.',
    credit: { scenarios: ['ra.ctx.1', 'ra.ctx.2', 'ra.rec.3'], interactive: 'positions', note: 'Choose a set of positions that can describe the room, and answer the three checks.' },
    takeaway: 'Use several positions that differ in distance and in nearby walls. Use a corner only when the corner is what you are testing. The method you use sets how many you need.',
  },
  twoMic: {
    title: 'The decay reader',
    goal: 'Read T20, T30 and EDT from a decay, band by band, and see a fit (the straight line laid along the decay) refused when the range above the noise floor is too short.',
    credit: { scenarios: ['ra.two.1', 'ra.two.2', 'ra.two.3'], interactive: 'decayRead', note: 'See one refused fit and one valid fit in THE DECAY READER, and answer the three checks.' },
    takeaway: 'T20 is read from −5 to −25 dB (×3), T30 from −5 to −35 dB (×2) and EDT over the first 10 dB (×6). The multiplier scales each one to a 60 dB decay. Each reading must end at least 10 dB above the noise floor. Report them separately, band by band.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the noise, the range, the processing and the room’s state before you trust the number. Turn the source up only within safe, clean limits.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a room test in order, choose and justify a setup for each of two briefs, and say what a result can be called.',
    credit: { scenarios: ['ra.prac.order', 'ra.prac.gain', 'ra.prac.setup1', 'ra.prac.setup2', 'ra.prac.3', 'ra.mix.1', 'ra.mix.2', 'ra.mix.3'], note: 'Put the test in order, answer the headroom check, complete both briefs, and answer the four reasoning cards. The measurement sheet is optional.' },
    takeaway: 'Name the target, keep the positions repeatable, and capture an unclipped tail that is long enough. Refuse unsupported fits and keep T20 / T30 / EDT apart. Say plainly which positions and which room state the result covers.',
  },
};

/* THE CHECKS. Lesson refs (comments only): snd L5, L23, L26–L28 · set L5–L6, L19, L43 · mic L11–L21 ·
 * place L23–L24 · ctx L23, L33–L41 · two L26–L28 · prac L44–L51. */
const scenarios: MikingScenario[] = [
  {
    id: 'ra.snd.1',
    page: 'sound',
    prompt: 'You move the receiver from seat A to seat B and keep everything else. Is it the same impulse response?',
    options: ['A different one: each pair of positions has its own', 'The same, since the room and the source are unchanged', 'The same, as long as both seats are the same height'],
    correct: 'A different one: each pair of positions has its own',
    explain: 'An impulse response describes one source–receiver pair: move either position and the arrivals, their timing and their strength change.',
    why: {
      'The same, since the room and the source are unchanged': 'The paths from the source to the new seat — direct and reflected — are all different.',
      'The same, as long as both seats are the same height': 'The same height is not enough: the distance and the nearest walls still differ.',
    },
  },
  {
    id: 'ra.snd.2',
    page: 'sound',
    prompt: 'At a side seat about 1 m from the wall, what arrives soon after the direct sound?',
    options: ['An early reflection off that wall', 'Nothing, until the whole room has filled', 'The rear wall’s reflection, ahead of the rest'],
    correct: 'An early reflection off that wall',
    explain: 'The bounce off the nearby wall travels only a little farther than the direct sound, so it arrives early. That is part of why the side seat differs from the others. A bare wall sends back a strong reflection; closed curtains soften it, the highs most.',
    why: {
      'Nothing, until the whole room has filled': 'Reflections start arriving within milliseconds; the nearest surfaces come first.',
      'The rear wall’s reflection, ahead of the rest': 'The bounce off the rear wall has much farther to travel, so the side wall’s bounce comes much earlier.',
    },
  },
  {
    id: 'ra.snd.3',
    page: 'sound',
    prompt: 'The curtains were open for the first pass and are closed for the second. What happens to the comparison?',
    options: ['The room’s state changed: log it, or change it back', 'Nothing: curtains are not part of a room test', 'It improves, since curtains make a cleaner, clearer result'],
    correct: 'The room’s state changed: log it, or change it back',
    explain: 'Doors, curtains, panels, furniture, people and the air handling are all part of the result. For a before-and-after comparison, keep the state the same. If the change is the very thing you are comparing, log it.',
    why: {
      'Nothing: curtains are not part of a room test': 'They absorb sound: they are part of the room the test describes.',
      'It improves, since curtains make a cleaner, clearer result': 'A shorter decay is not automatically better — and the comparison is no longer like for like.',
    },
  },
  {
    id: 'ra.set.1',
    page: 'setting',
    prompt: 'A colleague suggests a starter pistol for a quick, loud impulse. What do you say?',
    options: ['Refuse: no explosive or firearm-like sources here', 'Fine, if everyone in the room wears hearing protection', 'Fine, if the room’s doors are left wide open'],
    correct: 'Refuse: no explosive or firearm-like sources here',
    explain: 'No explosive or firearm-like sources in this lab. A controlled sweep or interrupted noise from a test system is repeatable and safe at modest levels.',
    why: {
      'Fine, if everyone in the room wears hearing protection': 'Protection does not make an explosive source acceptable here: use a controlled test signal.',
      'Fine, if the room’s doors are left wide open': 'Open doors change the room, but the safety rule still stands: no explosive or firearm-like sources.',
    },
  },
  {
    id: 'ra.set.2',
    page: 'setting',
    prompt: 'You will sweep through the installed PA. What must the result be called?',
    options: ['System + room, with the PA and its preset named', 'The room’s reverberation time, plain and simple', 'Room only, once the PA’s processing is set flat'],
    correct: 'System + room, with the PA and its preset named',
    explain: 'Through the PA you measure the system plus the room along that path. The PA’s directivity, processing and coverage are all in the result, so label it system + room.',
    why: {
      'The room’s reverberation time, plain and simple': 'The system is in the result, so the result cannot be attributed to the room alone.',
      'Room only, once the PA’s processing is set flat': 'Flat processing still leaves the loudspeaker’s aim and coverage in the result.',
    },
  },
  {
    id: 'ra.set.3',
    page: 'setting',
    prompt: 'What do you log before the first sweep?',
    options: ['The room’s noise by band, and its state', 'The PA’s loudest possible level in the room', 'The color of the walls and of the floor'],
    correct: 'The room’s noise by band, and its state',
    explain: 'The noise floor sets how much range a decay has; the doors, curtains, people and air handling are part of what you measure.',
    why: {
      'The PA’s loudest possible level in the room': 'Louder is not the aim: you need enough range above the noise, at a safe level.',
      'The color of the walls and of the floor': 'Materials matter; their color does not.',
    },
  },
  {
    id: 'ra.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Why does the receiver’s chain need its automatic gain off?',
    options: ['It would change the decay as it happens', 'It would only change the color of the room', 'It slows the sweep down, so the test runs long'],
    correct: 'It would change the decay as it happens',
    explain: 'Automatic gain, noise reduction and gating raise or cut the tail as it falls, and that fall is the very thing you are measuring. Turn them off, or note any that cannot be turned off.',
    why: {
      'It would only change the color of the room': 'It changes the level over time — the decay itself, not just the color.',
      'It slows the sweep down, so the test runs long': 'It does not touch the sweep; it changes the recorded tail.',
    },
  },
  {
    id: 'ra.mic.1',
    page: 'microphone',
    prompt: 'Which source should you use to test the room’s own reverberation?',
    options: ['A broadly radiating, known test source', 'The house PA, aimed as it is for shows', 'A loud hand clap, repeated at each seat'],
    correct: 'A broadly radiating, known test source',
    explain: 'The test source sends sound broadly in every direction, and its output is known. At a performer position, it lets the room, not one loudspeaker’s aim, shape the result.',
    why: {
      'The house PA, aimed as it is for shows': 'That measures the system plus the room — a different question.',
      'A loud hand clap, repeated at each seat': 'Claps are inconsistent and barely excite the lows, so do not use them for a result you will compare.',
    },
  },
  {
    id: 'ra.mic.2',
    page: 'microphone',
    prompt: 'Only a directional vocal mic is in the case. Can it stand in for the receiver?',
    options: ['Only to show one perspective, labeled that way', 'It can: a vocal mic records an impulse response too', 'It can, if it is aimed at the source'],
    correct: 'Only to show one perspective, labeled that way',
    explain: 'An omni measurement mic is the common receiver. A directional mic can show the room from one chosen perspective, but do not swap it in for the usual receiver without saying so.',
    why: {
      'It can: a vocal mic records an impulse response too': 'It does record one, but only from its own perspective. That is not the room result the method asks for.',
      'It can, if it is aimed at the source': 'Aimed or not, it still favors sound from one direction, and the room’s sound arrives from all directions.',
    },
  },
  {
    id: 'ra.mic.3',
    page: 'microphone',
    prompt: 'Which test signal gives a repeatable impulse response?',
    options: ['A controlled sweep, deconvolved in software', 'A clap, as loud as the person can make it', 'Whatever music the band is rehearsing that day'],
    correct: 'A controlled sweep, deconvolved in software',
    explain: 'A controlled sweep from a stable source is repeatable when nothing clips and the whole tail is captured. Software then deconvolves the recording (turns it into an impulse response). Interrupted noise (steady noise, suddenly stopped) can estimate the decay in each band too.',
    why: {
      'A clap, as loud as the person can make it': 'Loud does not make it consistent, and it barely excites the lows.',
      'Whatever music the band is rehearsing that day': 'Music changes all the time: it is not a controlled test signal.',
    },
  },
  {
    id: 'ra.place.1',
    page: 'placement',
    prompt: 'Between receiver A and receiver B, what changes?',
    options: ['Only the receiver’s position', 'The source’s position and the gain', 'The receiver and the room’s curtains'],
    correct: 'Only the receiver’s position',
    explain: 'Move only the receiver, document the difference, and repeat — the source, the settings and the state stay the same.',
    why: {
      'The source’s position and the gain': 'Two changes at once: you could not tell which one made the difference.',
      'The receiver and the room’s curtains': 'The curtains are the room’s state: keep them as they were.',
    },
  },
  {
    id: 'ra.place.2',
    page: 'placement',
    prompt: 'Why a seated ear height for these receivers?',
    options: ['It is where the listeners’ ears will be', 'It is the single height all room tests use', 'It keeps the stand from being seen'],
    correct: 'It is where the listeners’ ears will be',
    explain: 'A seated listener’s ears are about 1.2 m (4 ft) above the floor, so that is a sensible height for an audience seat. There is no universal height: the method you use sets it.',
    why: {
      'It is the single height all room tests use': 'No single height fits every room test. A method may name its own, and this lab uses 1.2 m because that is where seated ears are.',
      'It keeps the stand from being seen': 'Sightlines matter in a show, but the height follows the listener.',
    },
  },
  {
    id: 'ra.place.3',
    page: 'placement',
    prompt: 'You run a second pass after new panels go up. How do you find the same spots?',
    options: ['Marked spots and measured distances', 'Roughly where the chairs seemed to be', 'Wherever the mic stand fits on the day'],
    correct: 'Marked spots and measured distances',
    explain: 'Mark the positions and measure the distances so the second pass can repeat them. Then any change comes from the panels, not from a moved mic.',
    why: {
      'Roughly where the chairs seemed to be': 'A rough guess moves the receiver, and that changes the result.',
      'Wherever the mic stand fits on the day': 'A different spot gives a different impulse response.',
    },
  },
  {
    id: 'ra.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Why do you hear more of the room at seat B than at seat A?',
    options: ['It gets less direct sound but as much room sound', 'It is nearer the curtains than seat A is', 'The source points its sound at the back'],
    correct: 'It gets less direct sound but as much room sound',
    explain: 'Farther from the source, the direct sound gets weaker while the reverberant sound stays much the same throughout the room, so you hear more of the room.',
    why: {
      'It is nearer the curtains than seat A is': 'Seat B is the one farther from the curtains. What matters is its greater distance from the source.',
      'The source points its sound at the back': 'An omni test source sends sound broadly in every direction.',
    },
  },
  {
    id: 'ra.ctx.1',
    page: 'context',
    prompt: 'You take one reading in the middle of the room. What can it describe?',
    options: ['That one point, not the room', 'The whole room, since it is the center', 'All the seats, once it is averaged'],
    correct: 'That one point, not the room',
    explain: 'One reading at the center never replaces readings at several positions: choose spots that differ in distance, in nearby walls and in coverage.',
    why: {
      'The whole room, since it is the center': 'A reading at the center covers one source–receiver pair, like any other reading.',
      'All the seats, once it is averaged': 'One reading has nothing to average.',
    },
  },
  {
    id: 'ra.ctx.2',
    page: 'context',
    prompt: 'A booth’s decay got shorter after treatment. Is it now better for recording?',
    options: ['Too soon to say: reflections and color matter too', 'It is: a shorter decay makes a better recording', 'It is, as long as the booth is also a little larger'],
    correct: 'Too soon to say: reflections and color matter too',
    explain: 'A shorter reported decay does not by itself mean a better recording: early reflections, coloration and the position matter as well.',
    why: {
      'It is: a shorter decay makes a better recording': 'Shorter suits some uses, not all: the early reflections and the color matter too.',
      'It is, as long as the booth is also a little larger': 'Size changes many things; the decay alone still does not decide quality.',
    },
  },
  {
    id: 'ra.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · When is a seat in the back corner a good receiver position?',
    options: ['When the corner itself is what you test', 'When the room is too large for the stand', 'When the source is in the opposite corner'],
    correct: 'When the corner itself is what you test',
    explain: 'A corner, with two walls and the floor close by, does not represent the room. Use one only when that position itself is the target.',
    why: {
      'When the room is too large for the stand': 'The size of the room is not a reason: the corner’s close walls are the problem.',
      'When the source is in the opposite corner': 'That does not make the corner’s own reflections go away.',
    },
  },
  {
    id: 'ra.two.1',
    page: 'twoMic',
    prompt: 'The decay has 40 dB of range above its noise floor. Which figure can it support?',
    options: ['T20, since T30 needs 45 dB', 'T30, since it is the longer fit', 'Neither, without 60 dB of range'],
    correct: 'T20, since T30 needs 45 dB',
    explain: 'The end of each fit must sit 10 dB above the floor: T20 (to −25 dB) needs about 35 dB of range, T30 (to −35 dB) about 45. With 40 dB, T20 is valid; T30 is not.',
    why: {
      'T30, since it is the longer fit': 'T30’s end, −35 dB, would sit only 5 dB above this floor, so the fit is refused.',
      'Neither, without 60 dB of range': 'Neither needs 60 dB: they estimate the 60 dB decay from a shorter fit.',
    },
  },
  {
    id: 'ra.two.2',
    page: 'twoMic',
    prompt: 'T20 reads 1.2 s. What does that number mean?',
    options: ['An estimate of a 60 dB decay time', 'The time for the sound to fall by 20 dB', 'The time for the sound to fall by 25 dB'],
    correct: 'An estimate of a 60 dB decay time',
    explain: 'T20 is fitted from −5 to −25 dB and extended to 60 dB (×3): an estimate of a 60 dB decay, not the time the sound took to fall 20 dB.',
    why: {
      'The time for the sound to fall by 20 dB': 'The 20 is the fitted range; the figure is extended to 60 dB.',
      'The time for the sound to fall by 25 dB': 'The fit runs from −5 to −25 dB, but the figure is the 60 dB time.',
    },
  },
  {
    id: 'ra.two.3',
    page: 'twoMic',
    prompt: 'The 125 Hz band has too little range for T30 or T20. What do you report?',
    options: ['That the band has too little range', 'The T30 anyway, marked as rough', 'A rerun with the source driven louder'],
    correct: 'That the band has too little range',
    explain: 'If neither fit is supported, report too little range for T20 and T30 in that band; EDT needs less range and may still hold, so report it on its own. A rerun can add range: at a quieter time, with more averaging, or louder only within the source’s clean, safe limits.',
    why: {
      'The T30 anyway, marked as rough': 'A fit into the noise floor is not rough: it is unsupported.',
      'A rerun with the source driven louder': 'That is a new measurement, not a report — and louder only within the source’s clean, safe limits.',
    },
  },
  {
    id: 'ra.prac.gain',
    page: 'practice',
    prompt: 'What do you check about the levels before the sweep?',
    options: ['Clean input, no output limiting, range for the tail', 'The level as high as the PA will go without a fault', 'The input set low, so nothing could possibly clip'],
    correct: 'Clean input, no output limiting, range for the tail',
    explain: 'Watch the input for clipping and the output for limiting, at a safe, modest level, with enough range for the decay above the floor.',
    why: {
      'The level as high as the PA will go without a fault': 'Not the PA’s maximum: a safe level that stays clean, with enough range above the noise.',
      'The input set low, so nothing could possibly clip': 'Setting the input too low buries the tail in the input’s own noise.',
    },
  },
  {
    id: 'ra.prac.3',
    page: 'practice',
    prompt: 'A sweep through the PA at three seats. What may the report call it?',
    options: ['System and room, at those seats', 'The room’s reverberation, room only', 'The whole venue, at all of its seats'],
    correct: 'System and room, at those seats',
    explain: 'The sweep went through the PA at three seats, so the result is system + room at those seats. Coverage and intelligibility are checked separately.',
    why: {
      'The room’s reverberation, room only': 'The PA is in the result, so the result cannot be attributed to the room alone.',
      'The whole venue, at all of its seats': 'Three seats describe those three seats, not the whole venue.',
    },
  },
  {
    id: 'ra.mix.1',
    page: 'practice',
    prompt: 'A report gives one broadband “RT60” from the room’s center. What is missing?',
    options: ['Bands, positions and the fit used', 'Nothing, if the number looks typical', 'Only the date that it was measured'],
    correct: 'Bands, positions and the fit used',
    explain: 'Report T20 / T30 / EDT separately, by band, at several positions, with the invalid bands marked and the method named.',
    why: {
      'Nothing, if the number looks typical': 'One number from one point hides how the decay differs from band to band and from seat to seat, and whether there was enough range above the noise.',
      'Only the date that it was measured': 'The date helps; the bands and positions are what the figure lacks.',
    },
  },
  {
    id: 'ra.mix.2',
    page: 'practice',
    prompt: 'The decay bends: steep at first, then slower. What do you do?',
    options: ['Report EDT and T30 separately; note the bend', 'Average the two slopes into one figure', 'Discard the run as a faulty measurement'],
    correct: 'Report EDT and T30 separately; note the bend',
    explain: 'Small rooms and non-diffuse spaces may not have one clean slope: report EDT and the later fits separately and say the decay is not a single slope.',
    why: {
      'Average the two slopes into one figure': 'An average describes neither part of the decay.',
      'Discard the run as a faulty measurement': 'A bend is information about the room, not a fault.',
    },
  },
  {
    id: 'ra.mix.3',
    page: 'practice',
    prompt: 'The PA result is labeled “room reverberation”. What is wrong?',
    options: ['It includes the system: say system + room', 'Nothing is wrong, if the PA is a good one', 'It should be labeled with the date only'],
    correct: 'It includes the system: say system + room',
    explain: 'The impulse response through the PA includes the system and the room; it cannot be attributed to the room alone.',
    why: {
      'Nothing is wrong, if the PA is a good one': 'A good PA is still in the result.',
      'It should be labeled with the date only': 'The date helps; the label must say what was measured.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'ra.sym.1',
    observation: 'The late part of the decay flattens into a level line',
    firstChecks: 'The noise floor; the range for the fit',
    options: ['The noise floor: the fit has run into it', 'A long reverberation that keeps going on', 'A fault in the measurement mic'],
    correct: 'The noise floor: the fit has run into it',
    explain: 'Once a decay merges with the noise floor, it has no usable late slope: check the range, use a shorter valid fit, or measure at a quieter time.',
    why: {
      'A long reverberation that keeps going on': 'A level line is the steady floor, not a decay.',
      'A fault in the measurement mic': 'Check the floor first: a flat tail is the usual sign of too little range.',
    },
  },
  {
    id: 'ra.sym.2',
    observation: 'One repeat run shows a sudden spike in the tail',
    firstChecks: 'A disturbance during the run: repeat it',
    options: ['A disturbance — a door, a cough: repeat it', 'A real late reflection that this room has', 'A feature of the room to put in the report'],
    correct: 'A disturbance — a door, a cough: repeat it',
    explain: 'Repeat each configuration to catch transient noise and movement; reject disturbed takes before fitting a slope.',
    why: {
      'A real late reflection that this room has': 'If it is not in the other repeats, it is not the room.',
      'A feature of the room to put in the report': 'A one-off spike is a disturbed take, not a property of the room.',
    },
  },
  {
    id: 'ra.sym.3',
    observation: 'The decay looks shortened and jumpy in the quiet parts',
    firstChecks: 'Noise reduction, gating or auto-gain in the chain',
    options: ['Gating or noise reduction left on', 'A room with an unusually short decay', 'The source turned up too far'],
    correct: 'Gating or noise reduction left on',
    explain: 'Processing that gates or reduces noise cuts the tail as it falls: turn it off, or note any processing that cannot be turned off.',
    why: {
      'A room with an unusually short decay': 'A real decay falls smoothly; jumps in the quiet parts point at processing.',
      'The source turned up too far': 'A source that is too loud shows up as clipping at the start, not as a jumpy tail.',
    },
  },
  {
    id: 'ra.sym.4',
    observation: 'The start of the recorded sweep is flat-topped',
    firstChecks: 'Input clipping or output limiting',
    options: ['Input clipping or output limiting', 'The room absorbing the sweep’s first part', 'A slow sweep, which tends to look like that'],
    correct: 'Input clipping or output limiting',
    explain: 'Watch the input for clipping and the output for limiting; reject clipped takes and set a modest level.',
    why: {
      'The room absorbing the sweep’s first part': 'A flat top is the electronics running out of range.',
      'A slow sweep, which tends to look like that': 'A clean sweep is never flat-topped.',
    },
  },
  {
    id: 'ra.sym.5',
    observation: 'Two passes a week apart disagree at the same seats',
    firstChecks: 'The room’s state and the positions on each sheet',
    options: ['The room’s state and the marked positions', 'The calendar date, which is part of the result', 'The software, which must have changed itself'],
    correct: 'The room’s state and the marked positions',
    explain: 'Compare the sheets first: the doors, curtains, furniture, people and air handling, and whether the mic went back to the exact marks.',
    why: {
      'The calendar date, which is part of the result': 'The date matters only through what changed in the room.',
      'The software, which must have changed itself': 'Check the room and the positions before blaming the software.',
    },
  },
  {
    id: 'ra.sym.6',
    observation: 'The PA engineer wants your mic in the house mix to hear the sweep',
    firstChecks: 'Keep it on the analyzer; coordinate the test',
    options: ['Keep it on the analyzer only', 'Route it in at a low level', 'Route it, then mute the PA'],
    correct: 'Keep it on the analyzer only',
    explain: 'A measurement mic is routed to the recording or analyzer input, never returned to the PA: coordinate the test with the operator instead.',
    why: {
      'Route it in at a low level': 'At any level it joins the loop it measures, and can feed back.',
      'Route it, then mute the PA': 'Then the test cannot run through the PA at all — and the routing risk stays.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'ra.prac.order',
    page: 'practice',
    prompt: 'A room test at two seats, start to finish: put the steps in order.',
    steps: [
      { text: 'Write the question and log the room’s state', early: 'The question and the state come first.' },
      { text: 'Log the background noise, band by band', early: 'The noise is logged before any test signal.' },
      { text: 'Set the receiver at seat A; check the chain', early: 'Place the receiver once the room is logged.' },
      { text: 'Sweep at a safe level; capture the tail; repeat', early: 'Sweep once the chain is checked.' },
      { text: 'Move only the receiver to seat B and repeat', early: 'Seat B comes after seat A is done.' },
      { text: 'Fit band by band; refuse what lacks range', early: 'Fit once the runs are captured.' },
    ],
    explain: 'Start with the question and the room’s state, then the noise, the receiver, the runs and the second seat. The fits come last, and any fit with too little range is refused.',
  },
];

const R = (id: string, label: string, role: SetupReason['role'], feedback: string): SetupReason => ({ id, label, role, feedback });
const setupTasks: SetupTask[] = [
  {
    id: 'ra.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A rehearsal room is getting new panels. Show what changed in the room’s decay.',
    setups: [
      { id: 'twoSeats', label: 'Omni source, three marked seats, sweeps before and after, same state', ok: true, power: 'none', feedback: 'Same source, same seats, same state: the panels are the only change.' },
      { id: 'noise', label: 'Interrupted noise at the same marked seats, before and after', ok: true, power: 'none', feedback: 'Interrupted noise can compare band decays too, repeated at the same seats.' },
      { id: 'centre', label: 'One clap at the center of the room, before and after', ok: false, power: 'none', feedback: 'One center reading and an inconsistent source cannot show the change reliably.' },
    ],
    reasons: [
      R('same', 'The same positions and room state both times', 'required', 'Only the panels may change.'),
      R('bands', 'Band-by-band decays, invalid bands marked', 'required', 'The change can differ from band to band.'),
      R('repeat', 'Each run repeated to catch disturbances', 'optional', 'A repeat shows which run caught a cough or a door.'),
      R('louder', 'The source driven louder afterward, for a cleaner tail', 'wrong', 'Keep the source level the same both times: only the panels may change.'),
    ],
    explain: 'More than one setup passes: the same seats and the same state make the comparison fair.',
  },
  {
    id: 'ra.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · The venue asks what its audience hears from the installed PA.',
    setups: [
      { id: 'pa', label: 'Sweeps through the PA at seats front to back, labeled system + room', ok: true, power: 'none', feedback: 'The actual system at listener seats, labeled for what it is.' },
      { id: 'paStanding', label: 'The same sweeps at standing-audience height for a standing show', ok: true, power: 'none', feedback: 'A standing audience’s ears are higher: the height follows the listener.' },
      { id: 'omni', label: 'The omni source on stage, reported as the PA’s sound', ok: false, power: 'none', feedback: 'The omni source tests the room, not the installed system.' },
    ],
    reasons: [
      R('label', 'The result labeled system + room, the preset named', 'required', 'It is not a room-only figure.'),
      R('route', 'The measurement mic to the analyzer only', 'required', 'Never back to the PA.'),
      R('coord', 'The test coordinated with the operator and the venue', 'optional', 'No unannounced sweeps.'),
      R('roomonly', 'Report it as the room’s reverberation', 'wrong', 'The system is in the result.'),
    ],
    explain: 'Either seat height passes when it follows the audience and the result is labeled system + room.',
  },
];

const predictions: Partial<Record<SourcePageId, Prediction>> = {
  microphone: { prompt: 'You sweep through the house PA. What will the result describe?', options: ['The room alone', 'The system and the room', 'The PA alone'], after: 'Build the chain for each question and read its label.' },
  placement: { prompt: 'Seat B is farther from the source than seat A. What changes most?', options: ['The balance of room sound and direct sound', 'Nothing much', 'Only the level'], after: 'Move the receiver and read what each seat stands for.' },
  context: { prompt: 'How many positions can describe a room?', options: ['One, in the middle', 'Several that differ', 'Every seat'], after: 'Choose a set and read why it works or not.' },
  twoMic: { prompt: 'Raise the noise floor. Which fit is refused first?', options: ['EDT', 'T20', 'T30'], after: 'Raise the NOISE and watch.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'ra.q.1',
    covers: 'setting',
    critical: true,
    prompt: 'Which explosive or firearm-like source may this lab use?',
    options: ['None at all', 'A starter pistol with protection', 'A firework, if it is outdoors'],
    correct: 'None at all',
    explain: 'No explosive or firearm-like sources in this lab: use a controlled sweep or interrupted noise.',
    why: { 'A starter pistol with protection': 'Protection does not make it acceptable here.', 'A firework, if it is outdoors': 'Outdoors or not: no explosive sources.' },
  },
  {
    id: 'ra.q.2',
    covers: 'setting',
    prompt: 'What does a sweep through the house PA measure?',
    options: ['The system and the room', 'The room alone, as it is', 'The loudspeakers alone'],
    correct: 'The system and the room',
    explain: 'The PA’s directivity, processing and coverage are in the result with the room, so label it system + room.',
    why: { 'The room alone, as it is': 'The system is in it.', 'The loudspeakers alone': 'The room is in it too.' },
  },
  {
    id: 'ra.q.3',
    covers: 'sound',
    prompt: 'Move the receiver to another seat. The impulse response…',
    options: ['is different at each seat', 'stays the same throughout', 'only changes its level'],
    correct: 'is different at each seat',
    explain: 'An impulse response belongs to one source–receiver pair.',
    why: { 'stays the same throughout': 'Every path to the new seat differs.', 'only changes its level': 'The timing and the reflections change too.' },
  },
  {
    id: 'ra.q.4',
    covers: 'sound',
    prompt: 'Which arrives first at any seat?',
    options: ['The direct sound', 'The floor’s bounce', 'The nearest wall’s bounce'],
    correct: 'The direct sound',
    explain: 'The straight path is the shortest: every reflection travels farther.',
    why: { 'The floor’s bounce': 'A bounce always travels farther than the straight path.', 'The nearest wall’s bounce': 'Even the nearest bounce travels farther than the straight path.' },
  },
  {
    id: 'ra.q.5',
    covers: 'setting',
    critical: true,
    prompt: 'Where does the measurement mic’s signal go?',
    options: ['The analyzer only', 'The PA, at a level kept low', 'The monitors on stage'],
    correct: 'The analyzer only',
    explain: 'It goes to a recording or analyzer input and is never returned to the PA.',
    why: { 'The PA, at a level kept low': 'Never into the PA: it would join the loop it measures.', 'The monitors on stage': 'Not to any loudspeaker: the analyzer only.' },
  },
  {
    id: 'ra.q.6',
    covers: 'sound',
    prompt: 'The curtains are closed between the two passes. The comparison…',
    options: ['has a changed room state', 'is unaffected by the curtains', 'becomes more accurate than before'],
    correct: 'has a changed room state',
    explain: 'Curtains are part of the room’s state: keep it the same, or log the change as the thing you are comparing.',
    why: { 'is unaffected by the curtains': 'Curtains absorb sound: they change the room.', 'becomes more accurate than before': 'It becomes a different comparison, not a more accurate one.' },
  },
];

export const F13_LESSON: Lesson = {
  id: 'F13',
  labId: 'field',
  title: 'Room Acoustics and Reverberation',
  subtitle: 'The room alone or the sound system in the room, seats that differ, a decay measured above the background noise — T20, T30 and EDT kept apart',
  noun: { one: 'room measurement', many: 'room measurements', about: 'measuring how a room responds to a test signal', subject: 'room' },
  model: F13_MODEL,
  micTypeIds: ['measRI', 'measFF'],
  zones: F13_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  setupPairs: [
    { label: 'Receivers A and B: only the receiver moves', A: { zone: 'ra.A' }, B: { zone: 'ra.B' }, variants: ['room'], line: 'The same source and room state, two seats: each pair of positions has its own impulse response.' },
    { label: 'Two seats in the PA’s coverage, front to back', A: { zone: 'ra.paA' }, B: { zone: 'ra.paB' }, variants: ['pa'], line: 'The installed system at two listener seats, measured front to back — system + room at each.' },
  ],
  orient: [
    { title: 'WHAT IT IS', text: 'A room test plays a test signal from a source at a performer position and records it with an omni measurement mic at a listener seat. The result is the room’s answer, called the impulse response, for that one pair of positions and that one room state.', src: 'F13-LESSON' },
    { title: 'WHERE YOU MEET IT', text: 'A studio or a booth before and after treatment, a rehearsal or concert space, a venue with an installed PA. The purpose decides the source: a test source for the room itself, the actual PA for what the audience hears.', src: 'F13-LESSON' },
    { title: 'WHAT IT DOES', text: 'The impulse response gives the decay figures T20, T30 and EDT (early decay time), band by band. Each one estimates the time for a 60 dB decay, and each needs enough range above the room’s noise.', src: 'RA-T' },
    { title: 'ITS SIZE', text: 'This lab draws a rehearsal room about 10 by 7 m with a 4 m ceiling, six rows of seats, an omni test source on a stand, and the receivers at a seated ear height of about 1.2 m. The room is a drawing; the method you use sets the real positions.', src: 'MEYER-MAPP' },
  ],
  sound: {
    stages: [
      { title: 'Direct', text: 'The straight path, first to arrive.' },
      { title: 'Early', text: 'The first bounces off the floor, the ceiling and the nearest walls.' },
      { title: 'Late', text: 'Reflections of reflections: the decay, down into the noise floor.' },
    ],
    attack: 'The direct sound arrives first, weaker the farther the seat.',
    body: 'The early reflections and the decay follow; how fast the decay falls is what the figures describe.',
    head: { diameterMm: 380, rods: 0, label: 'the omni test source', strikeSrc: 'F13-LESSON' },
  },
  setting: {
    items: [
      { id: 'state', label: 'the room’s state', short: 'ROOM STATE', note: 'Doors, curtains, panels, furniture, people and the air handling: log them for every run. Empty and occupied rooms differ.', prov: { kind: 'sourced', src: 'F13-LESSON', quote: 'Record whether doors, curtains, movable panels, furniture, audience, HVAC … are in their intended operating states (L5)' }, tag: 'LOG IT', scene: 'all' },
      { id: 'people', label: 'people near the receiver', short: 'PEOPLE', note: 'A person near the mic or a moved chair changes the reflections: keep people and stands out of the direct path and monitor from a safe place.', prov: { kind: 'sourced', src: 'F13-LESSON', quote: 'a person near the mic or a moved chair changes reflection conditions (L24)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'noise', label: 'the room’s noise', short: 'NOISE FLOOR', note: 'The bottom of each fit must sit at least 10 dB above it. That takes about 35 dB of decay for T20 and 45 dB for T30. Log the noise band by band, with the air handling set as it will be for the test.', prov: { kind: 'sourced', src: 'RA-T', quote: 'endpoint "at least 10dB above the noise floor"' }, tag: 'LOG IT', scene: 'all' },
      { id: 'pa', label: 'the installed PA', short: 'THE PA', note: 'Through it you measure the system and the room; your mic never goes back into it. Flown systems are for qualified riggers.', prov: { kind: 'sourced', src: 'F13-LESSON', quote: 'The measured IR includes system and room (L41); leave flown-system work to qualified personnel (L43)' }, tag: 'SYSTEM + ROOM', scene: 'stage' },
      { id: 'booth', label: 'a studio booth', short: 'BOOTH', note: 'Compare representative source and mic positions; repeat after moving panels or curtains, and log the positions and the room’s state each time.', prov: { kind: 'sourced', src: 'F13-LESSON', quote: 'Studio room or booth … repeat after moving panels or curtains (L33–L34)' }, tag: 'BEFORE / AFTER', scene: 'studio' },
    ],
    stage: 'IN A VENUE: coordinate with the operator and the venue, mute any audio that is not part of the test, keep stands and cables out of public walkways, and never run an unannounced sweep. Label any result through the PA as system + room.',
    studio: 'IN A STUDIO OR BOOTH: use the same marked positions before and after a change, and log the room’s state. A shorter decay alone does not mean better recordings.',
  },
  diagnostic,
  practice: {
    task: 'Choose a setup and positions for two briefs, and say what each result may be called. With the venue’s agreement and the room’s state logged, you can use the OBSERVATION SHEET in the next step, Mixed review, to write down what you did.',
    fields: ROOM_SHEET,
  },
  unknowns: [
    { text: 'The room — its size, its seats, its curtains, door and vent — and the source’s height are drawing defaults.', dims: ['yFloor'] },
    { text: 'The receivers’ seats and distance bands are drawing defaults around the drawn seats; only the seated ear height (1.2 m) is sourced, as a sensible listener height.', dims: [] },
    { text: 'The side seat’s distance from the wall (about 1 m) is the proposal’s drawing default for the wall-proximity flag.', dims: [] },
    { text: 'The decay curves and their bands are made-up examples; the fit ranges, factors and the 10 dB margin are sourced.', dims: [] },
  ],
  live: { wedges: [] },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules: the method you use sets the real source and receiver positions, how many you need and how you report the results. Experiment, and trust your ears and the room as well as the figures. The lab is silent and draws a simplified picture: an example room, straight sound paths with one bounce each, and decay curves that are made-up examples.',
  copy: F13_COPY,
};
