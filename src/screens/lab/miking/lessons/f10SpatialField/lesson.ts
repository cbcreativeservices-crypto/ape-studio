/**
 * F10 SPATIAL AND SPECIALIST FIELD PICKUP — the lesson as DATA, written to
 * the 2026-10-07 journey (MEET IT and STARTING SETUPS given here). Words from
 * the owner's lesson (docs/labs/miking/source_text/
 * F10-Spatial-and-Specialist-Field-Pickup-Miking-Technique.txt; "L<n>" in
 * comments only); research in docs/labs/miking/spatial_field/; corrections in
 * CORRECTIONS_LOG.md "Lab 6 · group 6" — the lightning wait said as "30
 * minutes after the last lightning or thunder" (L44), the hydrophone/contact
 * comparison left to F16/F04 (D-6B-4), the institutional wording stripped
 * (L2, L3, L45–L55). Owner ruling 2026-10-04: suggested starting points, no
 * sources, brands or badges on screen. FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom } from '../../engine/model/types.ts';
import { BRAND_REASON, hollowSymptom, polarityDelay, removeDelay } from '../shared/bowed/bowedItems.ts';
import { F10_MODEL } from './geometry.ts';
import { F10_ZONES } from './model.ts';
import { F10_COPY } from './copy.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet the scene: the listener’s point, the scene front, the sources and the place around them. See how sound reaches the listener from every side, and decide the deliverable first: what people will hear the recording on.',
    credit: { scenarios: ['sp.meet.1', 'sp.meet.2', 'sp.meet.3'], note: 'Answer the three checks on the listener’s point, the arriving sound and the deliverable.' },
    takeaway: 'Start from the listener: where they are, which way they face, what they will listen on. A spatial mic hears everything that reaches its place — it cannot later isolate one source.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real spatial rigs drawn at the listener’s point — a binaural head, an Ambisonic mic with a close mic on the source, a five-channel array, Double M/S, a front pair with a rear add-on — each with its stand and the directions its capsules point. Then learn what to settle before any mic goes up.',
    credit: { scenarios: ['sp.set.1', 'sp.set.2', 'sp.set.3'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Choose the rig by the deliverable, start at the listener’s point facing the scene front, and record a separate close mic when a source must be clear. Keep the walkway clear, the stand stable and everyone safe.',
  },
  microphone: {
    title: 'Choose the system',
    goal: 'Choose a spatial system by what it delivers — two ear channels for headphones, four raw capsule tracks (A-format) for a sound field you can turn later, three Double M/S tracks, five channels for a speaker layout — not by its brand.',
    credit: { scenarios: ['sp.mic.1', 'sp.mic.2', 'sp.mic.3', 'sp.mic.4', 'sp.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Binaural for headphones; Ambisonics for a field that can be turned and rendered; Double M/S for a compact, adjustable surround recording; a spaced array for a speaker layout. None isolates a source; none is a calibrated measurement.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and move the rig yourself — its place, its height, its front — and see what changes: the distance to the source, how far the rig’s front is turned from the scene front, and whether the rig blocks the walkway.',
    credit: { scenarios: ['sp.place.1', 'sp.place.2', 'sp.place.3', 'sp.rec.2'], interactive: 'twoZones', note: 'Rest the rig in two different suggested starting points, clear of the walkway, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'A spatial rig is a point of view: where a listener would be, at their height, facing the scene front. Make one change at a time, log the front and the height, and never place the rig in a public route.',
  },
  context: {
    title: 'Channels and destinations',
    goal: 'Keep the four Ambisonic tracks in order, with matched and linked gain. Choose the output convention, send nothing full-range to the LFE (the low-frequency effects channel), check each destination, and keep a spatial mic out of a live PA.',
    credit: { scenarios: ['sp.ctx.1', 'sp.ctx.2', 'sp.ctx.3', 'sp.rec.3'], interactive: 'aformatDrill', note: 'Fix the four tracks in the drill (it is done when nothing is left to fix), then answer the four checks.' },
    takeaway: 'The channel map is part of the recording. Write down the order, gain, mounting, front and output convention. Keep the raw tracks, check every destination on its real decoder, and never feed the spatial mic back into the PA.',
  },
  twoMic: {
    title: 'An array and a close mic',
    goal: 'An Ambisonic mic at the listener’s point and a close mic on the singer: see how much earlier the close mic hears the singer, what polarity does and does not change, and why the two stay separate layers.',
    credit: { scenarios: ['sp.two.1', 'sp.two.2', 'sp.two.3', 'sp.two.4'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The close mic hears the source milliseconds before the array. Summed as they are, they cause comb filtering or a doubled sound; kept as two layers, each does its job. Flipping polarity turns the signal upside down; it never changes the arrival time.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the channel map and the physical setup first — the track order, the gains, the front, the wind cover, the routing — before reaching for processing.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a spatial recording in order, choose and justify a setup for each of two briefs, and say what would justify adding a close mic to the array.',
    credit: { scenarios: ['sp.prac.order', 'sp.prac.gain', 'sp.prac.setup1', 'sp.prac.setup2', 'sp.prac.3', 'sp.mix.1', 'sp.mix.2', 'sp.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The field sheet is optional — it needs a real place and permission.' },
    takeaway: 'To pass, start from the deliverable, choose the listener’s point, log which way is front, keep the channel map right and written down, check the destinations, and keep the place and its people safe. Choosing by brand or by a “bigger” array does not pass. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: sp.meet.* L4–L6 · sp.set.* L42–L44
 * (corrected) · sp.mic.* L11–L24 · sp.place.* L12, L26, L30 · sp.ctx.* L24,
 * L34–L41 · sp.two.* L6, L41 · sp.prac.* / sp.mix.* L45–L52. */
const scenarios: MikingScenario[] = [
  {
    id: 'sp.meet.1',
    page: 'meet',
    prompt: 'Before choosing a spatial mic, what do you decide first?',
    options: ['What the listener will hear it on, and from where', 'Which of the mics has the most capsules inside it', 'How loud the loudest source in the place is'],
    correct: 'What the listener will hear it on, and from where',
    explain: 'Define the listening setup before the recording setup: headphones, a named speaker layout, a turnable scene, stereo or mono — and the listener’s point of view.',
    why: {
      'Which of the mics has the most capsules inside it': 'The number of capsules does not tell you what the listener needs. The destination decides the capture.',
      'How loud the loudest source in the place is': 'Level is set later with gain. The destination comes first.',
    },
  },
  {
    id: 'sp.meet.2',
    page: 'meet',
    prompt: 'Can a surround or Ambisonic mic give you one source by itself later?',
    options: ['It cannot: it hears everything at its place', 'It can: each source has its own capsule in the array', 'It can, if the capture uses four or more channels'],
    correct: 'It cannot: it hears everything at its place',
    explain: 'A spatial mic records everything that arrives where it stands: the traffic, the wind and the wall reflections along with the source. A decoder can point a virtual mic toward a source, but the rest of the place still comes with it. Record a separate close mic if a source must be clear.',
    why: {
      'It can: each source has its own capsule in the array': 'The capsules point in directions, not at sources: each hears the whole place.',
      'It can, if the capture uses four or more channels': 'More channels give direction, not isolation.',
    },
  },
  {
    id: 'sp.meet.3',
    page: 'meet',
    prompt: 'A walker passes on the listener’s left. What tells the listener’s ears where the sound is?',
    options: ['The left ear hears it a little earlier and louder', 'Only the left ear hears it, while the right is shaded', 'Both ears hear it at the same time and level'],
    correct: 'The left ear hears it a little earlier and louder',
    explain: 'Time and level differences between the ears, and the outer ears’ shaping, carry direction. A binaural head keeps those cues. It does not turn, so it keeps one point of view.',
    why: {
      'Only the left ear hears it, while the right is shaded': 'The far ear still hears it — later and quieter, shaded by the head.',
      'Both ears hear it at the same time and level': 'That is a sound on the center line — ahead, behind or above — not one to the side.',
    },
  },
  {
    id: 'sp.set.1',
    page: 'setups',
    prompt: 'You hear thunder while finishing an outdoor take. What now?',
    options: ['Stop and get inside a safe place at once', 'Finish the take first, then shelter the mics', 'Lower the stand and keep recording'],
    correct: 'Stop and get inside a safe place at once',
    explain: 'When thunder is heard, get inside a safe place immediately — no take is worth it. Wait 30 minutes after the last lightning or thunder before going back out.',
    why: {
      'Finish the take first, then shelter the mics': 'Thunder means lightning can strike now. People first, then the gear.',
      'Lower the stand and keep recording': 'A lower stand does not make outdoors safe in a storm.',
    },
  },
  {
    id: 'sp.set.2',
    page: 'setups',
    prompt: 'The best-sounding spot is in the middle of a public walkway. What do you do?',
    options: ['Find a place clear of the route', 'Set up there and stay beside the stand', 'Use a wider array so people see it'],
    correct: 'Find a place clear of the route',
    explain: 'Never block a public route with a stand or a wide array, and never leave stands unattended where people walk. Walk and listen at other places clear of the route.',
    why: {
      'Set up there and stay beside the stand': 'Standing beside it still blocks the way.',
      'Use a wider array so people see it': 'A wider array blocks more of the way.',
    },
  },
  {
    id: 'sp.set.3',
    page: 'setups',
    prompt: 'Why record a close mic on the singer as well as the Ambisonic take?',
    options: ['The array cannot isolate the singer later', 'The array cannot be used without a second mic', 'The close mic makes the array sound wider'],
    correct: 'The array cannot isolate the singer later',
    explain: 'A spatial capture hears the singer with the whole place. A close mic on its own channel gives the clear voice a mix may need — a second layer, not a replacement.',
    why: {
      'The array cannot be used without a second mic': 'An array works on its own. Add a close mic when a source must be clear.',
      'The close mic makes the array sound wider': 'A close mic adds clarity, not width.',
    },
  },
  {
    id: 'sp.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Where do you start with a spatial mic?',
    options: ['At the listener’s point, facing the scene front', 'As close as possible to the loudest source there', 'Wherever the stand fits most easily on the ground'],
    correct: 'At the listener’s point, facing the scene front',
    explain: 'A spatial capture is a point of view: start where a listener would be, at their height, facing the scene front — then walk and listen.',
    why: {
      'As close as possible to the loudest source there': 'That is a close mic’s job; a spatial mic is the listener’s view.',
      'Wherever the stand fits most easily on the ground': 'The easiest spot may not be where a listener would be. Start at the listener’s point.',
    },
  },
  {
    id: 'sp.mic.1',
    page: 'microphone',
    prompt: 'Which setup is made mainly for headphones?',
    options: ['A binaural head', 'A five-channel spaced array', 'A pair of omnis two meters apart'],
    correct: 'A binaural head',
    explain: 'Two ear mics in a model head keep the head’s and the outer ears’ cues for headphone listening. On speakers, how well it works depends on the head and the processing.',
    why: {
      'A five-channel spaced array': 'That is made for a five-speaker layout.',
      'A pair of omnis two meters apart': 'A spaced pair is for loudspeakers; it has no head cues.',
    },
  },
  {
    id: 'sp.mic.2',
    page: 'microphone',
    prompt: 'What are the four raw tracks of a first-order Ambisonic mic?',
    options: ['A-format signals, to convert before use', 'Front-left, front-right, rear-left, rear-right', 'Four mono copies of the same sound field'],
    correct: 'A-format signals, to convert before use',
    explain: 'On most such mics they are the four capsules’ own signals (A-format). The mic’s own converter makes the field from them; only then is it turned and rendered.',
    why: {
      'Front-left, front-right, rear-left, rear-right': 'They are not speaker channels: playing them as such gives a wrong picture.',
      'Four mono copies of the same sound field': 'Each capsule points in its own direction, so the four signals differ. They only make sense together.',
    },
  },
  {
    id: 'sp.mic.3',
    page: 'microphone',
    prompt: 'You recorded with a Double M/S rig. What must you know before decoding?',
    options: ['Which side of the figure-8 is positive', 'Which brand made each of the three mics', 'How many speakers the room has'],
    correct: 'Which side of the figure-8 is positive',
    explain: 'The decode adds and subtracts the figure-8’s signal, called the Side. If you do not know which side of the figure-8 is positive, left and right can end up swapped. Mark it before recording, and check the decode with a walker.',
    why: {
      'Which brand made each of the three mics': 'A brand does not set the decode. The Side’s polarity does.',
      'How many speakers the room has': 'The number of speakers cannot tell you left from right. The decode needs the Side’s polarity.',
    },
  },
  {
    id: 'sp.mic.4',
    page: 'microphone',
    prompt: 'What does “.1” mean in a 5.1 delivery?',
    options: ['A separate low-frequency effects channel', 'A sixth mic for the room’s lowest sounds', 'A center mic set one meter higher'],
    correct: 'A separate low-frequency effects channel',
    explain: '“.1” is a delivery channel for low-frequency effects. It is not a sixth full-range ambience mic, and it does not mean that you need a subwoofer mic. Never send a full-range field channel to it.',
    why: {
      'A sixth mic for the room’s lowest sounds': 'No mic is needed for it: the mixer sends chosen low-frequency effects to it.',
      'A center mic set one meter higher': '“.1” is a channel, not a mic position.',
    },
  },
  {
    id: 'sp.place.1',
    page: 'placement',
    prompt: 'At what height do you start a binaural head for a standing audience?',
    options: ['About 1.7 m — a standing listener’s ears', 'About 3 m — above the heads of the crowd', 'About 0.5 m — away from the wind up high'],
    correct: 'About 1.7 m — a standing listener’s ears',
    explain: 'Put the ears where a listener’s would be: about 1.7 m standing, about 1.2 m seated — then listen and adjust.',
    why: {
      'About 3 m — above the heads of the crowd': 'That is not a listener’s point of view.',
      'About 0.5 m — away from the wind up high': 'That is too low for a listener’s ears. Protect the binaural head from wind with a cover instead.',
    },
  },
  {
    id: 'sp.place.2',
    page: 'placement',
    prompt: 'You turn the rig 40° away from the scene front. What changes?',
    options: ['The picture turns: front sounds land off to one side', 'Nothing: a spatial mic hears all the way around anyway', 'Only the level of the front source drops a little'],
    correct: 'The picture turns: front sounds land off to one side',
    explain: 'The rig’s front is the listener’s front: turn the rig, and the whole picture turns. Point the rig at the scene front and log its direction.',
    why: {
      'Nothing: a spatial mic hears all the way around anyway': 'It hears all around, but its front decides where each sound is placed.',
      'Only the level of the front source drops a little': 'The direction of every sound changes, not only the level.',
    },
  },
  {
    id: 'sp.place.3',
    page: 'placement',
    prompt: 'There is a power line overhead near your spot. How far away must the stands and mics stay?',
    options: ['At least 3.1 m (10 ft), farther if unsure', 'About 1 m, as long as nothing is touching', 'Closer is fine if the stand is a short one'],
    correct: 'At least 3.1 m (10 ft), farther if unsure',
    explain: 'Keep poles, stands and every mic at least 3.1 m (10 ft) from overhead power lines — farther for higher voltages or if you do not know the voltage.',
    why: {
      'About 1 m, as long as nothing is touching': 'Electricity can jump a gap. Stay at least 3.1 m (10 ft) away.',
      'Closer is fine if the stand is a short one': 'A stand can be raised, tipped or carried: keep it at least 3.1 m (10 ft) away.',
    },
  },
  {
    id: 'sp.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What must a spatial mic’s stand never block?',
    options: ['A public route people need', 'The view of the nearest window', 'The sound of the nearest wall'],
    correct: 'A public route people need',
    explain: 'Never block a public route with a stand or a wide array, and never leave stands unattended where people walk.',
    why: {
      'The view of the nearest window': 'The view does not affect safety. What matters is keeping the route clear for people.',
      'The sound of the nearest wall': 'A wall’s reflection is part of the place, not a safety question.',
    },
  },
  {
    id: 'sp.ctx.1',
    page: 'context',
    prompt: 'Two of the four Ambisonic tracks are swapped. What happens to a source?',
    options: ['It lands in the wrong direction', 'It gets louder but stays in the same place', 'Nothing: the converter sorts the tracks'],
    correct: 'It lands in the wrong direction',
    explain: 'The converter expects a certain capsule on each track. A swap mirrors the field, so sounds land in the wrong places. Label the tracks from the mic’s manual and check with a test source.',
    why: {
      'It gets louder but stays in the same place': 'A swap moves the image; it does not make the source louder.',
      'Nothing: the converter sorts the tracks': 'The converter cannot know which capsule is on which track.',
    },
  },
  {
    id: 'sp.ctx.2',
    page: 'context',
    prompt: 'A file has four channels named “ambi”. What do you need before playing it?',
    options: ['Its channel order and convention, from its log', 'Nothing: four channels means first-order B-format', 'Only the sample rate of the file'],
    correct: 'Its channel order and convention, from its log',
    explain: 'FuMa and ambiX are two conventions that order and scale the channels differently. Never infer the format from “four channels” or a file name: read the metadata or the log.',
    why: {
      'Nothing: four channels means first-order B-format': 'Four channels could be A-format, FuMa or ambiX — or something else.',
      'Only the sample rate of the file': 'The rate matters, but the order and convention decide the picture.',
    },
  },
  {
    id: 'sp.ctx.3',
    page: 'context',
    prompt: 'At a live event, should the field array feed the local PA?',
    options: ['Keep it on its own path, to the stream only', 'Feed it in: it makes the PA sound more spacious', 'Feed it in, as long as it is at a low level'],
    correct: 'Keep it on its own path, to the stream only',
    explain: 'An open array near a PA hears the PA. If the array’s signal goes back into the PA, it can make a feedback path. Keep it for the stream or the recording; use close mics for the PA.',
    why: {
      'Feed it in: it makes the PA sound more spacious': 'It brings the PA back into itself — a feedback path.',
      'Feed it in, as long as it is at a low level': 'A low level still closes the loop unless the routing and the margin before feedback have been worked out.',
    },
  },
  {
    id: 'sp.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · What decides which spatial capture you use?',
    options: ['The destination: headphones, speakers, a turnable scene', 'The number of capsules that the mic has inside it', 'Which one of them is the newest and most expensive model'],
    correct: 'The destination: headphones, speakers, a turnable scene',
    explain: 'The listening setup comes first: choose the capture that suits the destination, then check the recording on that same setup.',
    why: {
      'The number of capsules that the mic has inside it': 'The number of capsules does not tell you where the recording will be heard.',
      'Which one of them is the newest and most expensive model': 'Being new or expensive is not a reason to choose a mic. Choose by the destination.',
    },
  },
  {
    id: 'sp.two.1',
    page: 'twoMic',
    prompt: 'Played together, the close mic and the Ambisonic take sound smeared. Why?',
    options: ['The close mic hears the singer milliseconds earlier', 'The array reverses the polarity of the singer’s voice', 'The close mic is louder, so the two simply cancel'],
    correct: 'The close mic hears the singer milliseconds earlier',
    explain: 'The two mics are about 6 m apart, so the arrivals differ by about 17 ms. Summed as they are, they cause comb filtering or a doubled sound. Keep them as layers, or align on purpose and judge by ear.',
    why: {
      'The array reverses the polarity of the singer’s voice': 'Distance delays the sound; it does not flip the polarity.',
      'The close mic is louder, so the two simply cancel': 'The delay causes the cancellations; level only changes how deep they are.',
    },
  },
  polarityDelay('sp.two.2'),
  {
    id: 'sp.two.3',
    page: 'twoMic',
    prompt: 'You flip the close mic’s polarity and the blend with the array sounds fuller. What is a fair next step?',
    options: ['Match the levels, then compare both states in mono', 'Keep it inverted for this singer in all scenes', 'Set it back, as normal polarity is the right one'],
    correct: 'Match the levels, then compare both states in mono',
    explain: 'A fuller sum can fool the ear. Match the levels and compare both states. And remember: the delay of about 17 ms between the two mics stays the same, whatever the polarity.',
    why: {
      'Keep it inverted for this singer in all scenes': 'Distances change from place to place: judge each one, at matched levels.',
      'Set it back, as normal polarity is the right one': 'Neither state is right by rule: compare them at matched levels.',
    },
  },
  {
    id: 'sp.two.4',
    page: 'twoMic',
    prompt: 'What is a fair way to use the array and the close mic together?',
    options: ['Separate layers on their own channels', 'One channel with both mixed as you record', 'Keep only the louder of the two'],
    correct: 'Separate layers on their own channels',
    explain: 'The array captures the place; the close mic captures the voice. Kept apart, each can be judged and blended on purpose.',
    why: {
      'One channel with both mixed as you record': 'A blend made while recording cannot be undone.',
      'Keep only the louder of the two': 'Louder is not better: each layer has its own job.',
    },
  },
  {
    id: 'sp.prac.gain',
    page: 'practice',
    prompt: 'One of the four Ambisonic tracks peaks higher. What do you do?',
    options: ['Keep the four gains matched and linked', 'Turn that one track down on its own', 'Normalize each track separately afterwards'],
    correct: 'Keep the four gains matched and linked',
    explain: 'Use identical preamps with the same gain on all four, and change them together. One track turned down alone pulls the field away from it; set the linked gain for the loudest moment.',
    why: {
      'Turn that one track down on its own': 'Unmatched gain moves the image.',
      'Normalize each track separately afterwards': 'Never process the four raw tracks one by one.',
    },
  },
  {
    id: 'sp.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a close mic to the array?',
    options: ['A source that must be clear in the mix', 'More channels give more choice, so add one', 'The array needs more level than it has'],
    correct: 'A source that must be clear in the mix',
    explain: 'A close mic is worth adding when one source, such as speech or a performer, must be clear: the array cannot isolate it. Keep the close mic on its own channel, and judge its timing and blend by ear.',
    why: {
      'More channels give more choice, so add one': 'Each extra mic adds a layer to manage, so add one only for a clear reason.',
      'The array needs more level than it has': 'Level comes from gain, not from another mic.',
    },
  },
  {
    id: 'sp.mix.1',
    page: 'practice',
    prompt: 'A binaural take sounds great on headphones. Does that prove every listener hears direction accurately?',
    options: ['It is not proof: check the real destinations', 'It proves it: headphones are the true test', 'It proves it if the head was at a listener’s height'],
    correct: 'It is not proof: check the real destinations',
    explain: 'A pleasing headphone image is not proof of accurate direction for everyone. Check the actual headphones, speakers and downmixes, and record a plain stereo or mono version where needed.',
    why: {
      'It proves it: headphones are the true test': 'Headphones are the main reference, not proof for every listener.',
      'It proves it if the head was at a listener’s height': 'Height helps the point of view; it does not prove accuracy.',
    },
  },
  removeDelay('sp.mix.2'),
  {
    id: 'sp.mix.3',
    page: 'practice',
    prompt: 'Is a spatial field recording a calibrated measurement of the place?',
    options: ['It is not: a measurement needs its own method', 'It is, because the four capsules are matched', 'It is, once the gain of all four has been linked'],
    correct: 'It is not: a measurement needs its own method',
    explain: 'A spatial capture records a scene as a listener would hear it. A level or acoustic measurement needs a calibrated instrument, a defined method and a statement of how far off the result could be.',
    why: {
      'It is, because the four capsules are matched': 'Matched capsules are not a calibrated measurement chain.',
      'It is, once the gain of all four has been linked': 'Linked gain keeps the picture right; it does not calibrate the mic.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'sp.sym.turned',
    observation: 'The front source plays back off to one side',
    firstChecks: 'Was the rig’s front to the scene front? Is the front logged? Are the tracks in order?',
    options: ['Check the rig’s front and the track order', 'Pan the whole mix until the source is centered', 'Turn the front source up in the mix instead'],
    correct: 'Check the rig’s front and the track order',
    explain: 'A rig facing away turns the picture; two swapped tracks mirror it. Check the log and the channel map: a logged turn can be undone in the decoder, and a swap by putting the tracks back in order.',
    why: {
      'Pan the whole mix until the source is centered': 'Panning hides the cause; check the front and the map first.',
      'Turn the front source up in the mix instead': 'Turning a source up does not change its direction.',
    },
  },
  {
    id: 'sp.sym.wind',
    observation: 'Rumble on one capsule outdoors',
    firstChecks: 'Is every exposed capsule covered? Is the cover right for the rig? Is the stand vibrating?',
    options: ['Cover every capsule; check the stand', 'Cut all the low end on each of the channels', 'Turn that capsule’s gain down alone'],
    correct: 'Cover every capsule; check the stand',
    explain: 'Wind on one exposed capsule makes rumble. Cover the whole array without disturbing its spacing; a deep low cut can remove wanted low ambience.',
    why: {
      'Cut all the low end on each of the channels': 'A deep cut removes wanted low sound and leaves the cause.',
      'Turn that capsule’s gain down alone': 'Unmatched gain moves the image.',
    },
  },
  {
    id: 'sp.sym.lr',
    observation: 'The Double M/S decode has left and right swapped',
    firstChecks: 'Was the figure-8’s positive side marked the right way? Check with a walker.',
    options: ['Check the figure-8’s polarity in the decode', 'Swap the front and the rear Mid tracks around', 'Re-record it all with a wider array of mics'],
    correct: 'Check the figure-8’s polarity in the decode',
    explain: 'With the Side’s polarity the wrong way around, left and right swap. Mark the positive side before recording; flip it in the decode only once you have checked.',
    why: {
      'Swap the front and the rear Mid tracks around': 'That swaps front and rear, not left and right.',
      'Re-record it all with a wider array of mics': 'The capture is fine; the decode needs the Side’s polarity.',
    },
  },
  {
    id: 'sp.sym.lfe',
    observation: 'A 5.1 delivery booms with ambience on the subwoofer',
    firstChecks: 'Is a full-range field channel going to the LFE bus?',
    options: ['Take the field channel off the LFE', 'Turn the subwoofer down in the room', 'Add a sixth mic for the low end'],
    correct: 'Take the field channel off the LFE',
    explain: '“.1” is a separate low-frequency effects channel. Never send a full-range field channel to it.',
    why: {
      'Turn the subwoofer down in the room': 'That hides the routing error in one room only.',
      'Add a sixth mic for the low end': 'No mic is needed for “.1”.',
    },
  },
  {
    id: 'sp.sym.feedback',
    observation: 'Live: the PA rings when the field array is up',
    firstChecks: 'Lower the level at once. Is the array routed into the PA?',
    options: ['Lower it, then take the array off the PA', 'Turn the array up so that it covers the ringing', 'Move the array closer to the PA'],
    correct: 'Lower it, then take the array off the PA',
    explain: 'An array near the PA, fed into it, makes a feedback path. Lower the level, then keep the array on the stream path only. Avoid uncontrolled feedback.',
    why: {
      'Turn the array up so that it covers the ringing': 'More gain makes the feedback worse.',
      'Move the array closer to the PA': 'Closer to the PA, the array hears more of it.',
    },
  },
  hollowSymptom('sp.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'sp.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of an Ambisonic field recording in the order you would do them.',
    steps: [
      { text: 'Decide the destinations: headphones, a speaker layout, stereo, mono', early: 'Start with the deliverable.' },
      { text: 'Get permission; check the route, the weather and the ground', early: 'Permission and safety come before any setup.' },
      { text: 'Walk and listen; choose the listener’s point and the scene front', early: 'Choose the place once you know the job and the site.' },
      { text: 'Mount the mic upright, its front mark toward the scene front, wind cover on', early: 'Mount it once the place is chosen.' },
      { text: 'Label the four tracks from the manual; match and link the gain', early: 'The tracks are set once the mic is mounted.' },
      { text: 'Record; log the front, the mounting, the gain and the order', early: 'Record once the channels are right.' },
      { text: 'Convert with the mic’s own converter; check every destination', early: 'Convert and check after recording.' },
    ],
    explain: 'This is a sensible order. For phantom power, mute the outputs first and follow the equipment’s manual. For gain, use identical preamps, link them and set them for the loudest moment.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'sp.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A headphone documentary walk through a market: one listener’s point of view, people moving around, a walkway.',
    setups: [
      { id: 'a', label: 'A binaural head at a listener’s height, clear of the path', ok: true, power: 'phantom', feedback: 'A suggested start for headphones — check the take on the headphones it is for.' },
      { id: 'b', label: 'An Ambisonic mic upright, its front logged, rendered binaurally', ok: true, power: 'phantom', feedback: 'A suggested start: turnable later, rendered for headphones — keep the four tracks right.' },
      { id: 'c', label: 'A wide spaced array set up across the walkway', ok: false, power: 'phantom', feedback: 'Never block a public route.' },
      { id: 'd', label: 'In-ear mics fitted to a passer-by without asking', ok: false, power: 'phantom', feedback: 'Always get informed consent first.' },
      { id: 'e', label: 'A single close mic on one stall holder', ok: false, power: 'phantom', feedback: 'A close mic is not a listener’s point of view.' },
    ],
    reasons: [
      { id: 'r.dest', label: 'The destination is headphones, and this setup suits them', role: 'required', feedback: 'Say what the listener hears it on.' },
      { id: 'r.clear', label: 'The stand is clear of the walkway and attended', role: 'required', feedback: 'Say how the walkway stays clear and who stays with the stand.' },
      { id: 'r.front', label: 'The rig faces the scene front, and the front is logged', role: 'optional', feedback: 'A fair reason.' },
      BRAND_REASON('field recording'),
      { id: 'r.more', label: 'More capsules always give a better result', role: 'wrong', feedback: 'The number of capsules is not a reason. Choose by the destination.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: the destination first, a listener’s point of view, the way kept clear, and people asked for their consent.',
  },
  {
    id: 'sp.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · An outdoor concert streamed in surround and stereo, a PA on either side of the stage, a singer who must be clear.',
    setups: [
      { id: 'a', label: 'An Ambisonic mic in the audience, plus a close mic on the singer', ok: true, power: 'phantom', feedback: 'A suggested start: the place and the voice as two layers — keep the array off the PA.' },
      { id: 'b', label: 'A five-channel array in the audience, plus close mics for the PA', ok: true, power: 'phantom', feedback: 'A suggested start for a surround stream — check the stereo and mono downmix.' },
      { id: 'c', label: 'The audience array fed into the PA for more space', ok: false, power: 'phantom', feedback: 'That makes a feedback path.' },
      { id: 'd', label: 'Only the array, the singer taken from it later', ok: false, power: 'phantom', feedback: 'No array isolates the singer later.' },
      { id: 'e', label: 'Track 4 of the Ambisonic mic sent to the LFE', ok: false, power: 'phantom', feedback: 'Never send a full-range field channel to the LFE.' },
    ],
    reasons: [
      { id: 'r.paths', label: 'The stream and the PA are separate paths', role: 'required', feedback: 'Say how the array stays off the PA.' },
      { id: 'r.close', label: 'A close mic gives the clear voice the array cannot', role: 'required', feedback: 'Say how the singer stays clear.' },
      { id: 'r.check', label: 'The surround, stereo and mono versions are checked', role: 'optional', feedback: 'A fair reason.' },
      BRAND_REASON('concert stream'),
      { id: 'r.loud', label: 'Turn the array up until the crowd is louder', role: 'wrong', feedback: 'Louder is not a reason; you set the balance with the separate layers.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: separate stream and PA paths, a close mic for the voice, and every version checked.',
  },
];

const predictions: Lesson['predictions'] = {
  meet: { prompt: 'Before you move the walker: which ear hears the footsteps first when the walker passes on the left?', options: ['The left ear', 'The right ear', 'Both at once'], after: 'Now move WALK and watch the readout.' },
  microphone: { prompt: 'Which system would you choose for a listener on headphones?', options: ['A binaural head', 'A spaced five-channel array', 'Either one'], after: 'Now step through each SYSTEM.' },
  placement: { prompt: 'Predict: you move the rig 4 m toward the singer. What changes?', options: ['More of the singer, less of the square', 'More of the square', 'It depends on the place'], after: 'Rest the rig in two zones and read what each one suggests.' },
  twoMic: { prompt: 'If you flip the close mic’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'meet',
    prompt: 'What do you decide before choosing a spatial mic?',
    options: ['The destination and the listener’s point', 'The number of capsules the mic should have', 'The level of the loudest source in the place'],
    correct: 'The destination and the listener’s point',
    explain: 'The listening setup comes before the recording setup.',
    why: { 'The number of capsules the mic should have': 'The capsules you need depend on the destination. Decide that first.', 'The level of the loudest source in the place': 'Level is set with gain later.' },
  },
  {
    id: 'q.2',
    covers: 'meet',
    prompt: 'Can an Ambisonic capture later isolate one voice in a crowd?',
    options: ['It cannot: record a close mic for a clear voice', 'It can: the converter separates out the sources', 'It can, with enough capsules on the one mic'],
    correct: 'It cannot: record a close mic for a clear voice',
    explain: 'A spatial mic hears everything at its place; a first-order one gives an enveloping field, not separate voices.',
    why: { 'It can: the converter separates out the sources': 'The converter makes a field, not separate sources.', 'It can, with enough capsules on the one mic': 'Capsules give direction, not isolation.' },
  },
  {
    id: 'q.3',
    covers: 'meet',
    prompt: 'Which way does a spatial rig’s front point?',
    options: ['Toward the scene front', 'At the loudest source, wherever it is', 'Toward the nearest wall'],
    correct: 'Toward the scene front',
    explain: 'The rig’s front is the listener’s front: point the rig toward the scene front and write that down.',
    why: { 'At the loudest source, wherever it is': 'The front follows the listener, not the loudest thing.', 'Toward the nearest wall': 'The nearest wall does not set the front; the listener does.' },
  },
  {
    id: 'q.4',
    covers: 'setups',
    critical: true,
    prompt: 'You hear thunder during an outdoor take. When can you go back out?',
    options: ['30 minutes after the last lightning or thunder', 'As soon as the rain has stopped falling', 'When the thunder starts to sound farther away'],
    correct: '30 minutes after the last lightning or thunder',
    explain: 'Get inside a safe place at once; wait 30 minutes after the last lightning or thunder.',
    why: { 'As soon as the rain has stopped falling': 'Lightning can strike after the rain.', 'When the thunder starts to sound farther away': 'A distant storm can still strike.' },
  },
  {
    id: 'q.5',
    covers: 'setups',
    critical: true,
    prompt: 'How far must stands and mics stay from an overhead power line?',
    options: ['At least 3.1 m (10 ft), farther if unsure', 'About 1 m, as long as nothing is touching', 'Closer is fine for a short stand'],
    correct: 'At least 3.1 m (10 ft), farther if unsure',
    explain: 'At least 3.1 m (10 ft) — farther for higher voltages or if you do not know the voltage.',
    why: { 'About 1 m, as long as nothing is touching': 'Electricity can jump a gap.', 'Closer is fine for a short stand': 'A stand can be raised or tipped.' },
  },
  {
    id: 'q.6',
    covers: 'setups',
    prompt: 'The best spot is on a public walkway. What do you do?',
    options: ['Choose a place clear of the route', 'Set up there anyway and guard the stand', 'Use a compact rig so that it fits there'],
    correct: 'Choose a place clear of the route',
    explain: 'Never block a public route with a stand or an array.',
    why: { 'Set up there anyway and guard the stand': 'Guarding it still blocks the way.', 'Use a compact rig so that it fits there': 'Any stand in the way blocks it.' },
  },
];

export const F10_LESSON: Lesson = {
  id: 'F10',
  labId: 'field',
  title: 'Spatial and Specialist Field Pickup',
  subtitle: 'Start from the listener’s position: a binaural head, an Ambisonic mic, a five-channel array — and the channel map that keeps every channel in order',
  noun: { one: 'outdoor scene', many: 'outdoor scenes', about: 'recording the sound of a whole place with spatial mics', subject: 'the scene' },
  model: F10_MODEL,
  micTypeIds: ['spHead', 'spFoa', 'spDms'],
  zones: F10_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Spatial pickup records a place as a listener there would hear it — sounds in front, at the sides and behind — for headphones, a surround speaker layout or a scene that can be turned later and rendered (converted) for headphones or speakers.', src: 'LESSON' },
    { title: 'WHERE YOU MEET IT', text: 'Field recording, ambience for film and games, immersive and virtual-reality sound, and broadcasts of events. The rigs include a binaural head, a four-capsule Ambisonic mic, a surround array and a Double M/S rig.', src: 'LESSON' },
    { title: 'THE DELIVERABLE FIRST', text: 'The deliverable is the finished sound you hand over, such as a headphone mix or a surround mix. Each method suits a different one. Decide what the listener will hear it on — and where they are — before the mic goes up.', src: 'LESSON' },
    { title: 'WHAT IT IS NOT', text: 'No spatial array cleanly isolates one distant source, and none is a calibrated measurement. Record a separate close mic when a source must be clear. Experimentation is encouraged — walk, listen, and use your ears and the place.', src: 'LESSON' },
  ],
  sound: {
    stages: [
      { title: 'From every side', text: 'Sound reaches the listener’s point from the front source, the moving walker, the wall behind and the traffic beyond — each from its own direction.' },
      { title: 'Two ears, one head', text: 'The ear nearer a sound hears it a little earlier and louder; the outer ears shape it by direction. These cues tell a listener where things are.' },
      { title: 'The place itself', text: 'Reflections arrive milliseconds after the direct sound. A spatial capture keeps the place — and everything in it.' },
    ],
    attack: 'Short sounds — a footstep, a door — show direction most clearly.',
    body: 'Continuous sounds — a fountain, traffic, a crowd — make the surrounding bed of the place.',
    head: { diameterMm: 0, rods: 0, label: 'the listener’s point', strikeSrc: 'LESSON' },
  },
  setting: {
    items: [
      { id: 'traffic', label: 'traffic and wind', short: 'TRAFFIC · WIND', note: 'Any sound that reaches the mic stays in the recording. Cover every exposed capsule against wind; a windscreen is not waterproofing.', prov: { kind: 'illustrative', reason: 'the lesson L6, L39' }, tag: 'SPILL', scene: 'all' },
      { id: 'walls', label: 'walls and hard surfaces', short: 'REFLECTIONS', note: 'Walls and hard surfaces send the sound back a little late; the extra path sets how late. These reflections are part of the place, so note them in the log.', prov: { kind: 'illustrative', reason: 'the lesson L6' }, tag: 'ROOM SOUND', scene: 'all' },
      { id: 'speech', label: 'conversations nearby', short: 'PEOPLE', note: 'Speech that may be recognized needs the right permission for the place and the use.', prov: { kind: 'illustrative', reason: 'the lesson L6, L43' }, tag: 'PRIVACY', scene: 'all' },
      { id: 'route', label: 'the public walkway', short: 'WALKWAY', note: 'Never block it with a stand or a wide array; never leave stands unattended where people walk.', prov: { kind: 'illustrative', reason: 'the lesson L43' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'pa', label: 'the PA at an event', short: 'PA', note: 'An open array near a PA hears the PA. If the array’s signal goes back into the PA, it makes a feedback path. Keep the array on the stream path.', prov: { kind: 'illustrative', reason: 'the lesson L41' }, tag: 'FEEDBACK', scene: 'stage' },
    ],
    stage: 'An array near a PA hears the PA: keep the array’s signal out of the PA unless the routing and the margin before feedback have been worked out. Use close mics for the PA. Check the stream in surround, stereo and mono, in time with the picture.',
    studio: 'Keep the raw channels and a record of the channel map, gain, mounting, front, converter and output convention; store renders separately; check every destination the job asks for.',
  },
  diagnostic,
  practice: {
    task: 'Choose a spatial setup for a headphone walk and for a surround stream, describe an alternative, and explain what would justify a close mic. With a real place and permission, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'site', label: 'Site and permission', kind: 'text' },
      { id: 'capture', label: 'Capture', kind: 'choice', choices: ['binaural head', 'Ambisonic mic', 'Double M/S', 'five-channel array', 'other'] },
      { id: 'pos', label: 'Position, front and channel map', kind: 'text' },
      { id: 'dest', label: 'Destination, translation and limitation', kind: 'text' },
      { id: 'safety', label: 'Wind, weather and stand safety', kind: 'text' },
      { id: 'routing', label: 'Converter, output convention, stream and PA routing', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The ground under the listener’s point is the frame’s origin; the listener heights (1.7 m standing, 1.2 m seated) are a sound-system maker’s measurement-mic convention.', dims: [] },
    { text: 'The square, the singer, the walker’s path, the wall, the stage and the PA — places and sizes are drawing defaults.', dims: [] },
    { text: 'Every array spacing with no source (the five-channel array, the small and the wide squares) is drawn as an example layout, never a number; the model head’s ear spacing (150 mm) and the Ambisonic capsules’ radius (15 mm) are drawing defaults.', dims: [] },
    { text: 'The A-to-B conversion and the capsules’ cardioid shape in the drill are a simplified picture; a real converter corrects each capsule.', dims: [] },
    { text: 'The walker’s cues are straight paths with the speed of sound from the calculator; head shadow is said, not drawn.', dims: [] },
  ],
  live: { wedges: [] },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every place and listener is different: walk, listen, experiment, and trust your ears and the place. The lab is silent and draws a simplified picture: example scenes, example array layouts with no spacing given, the four-track conversion and capsule patterns as textbook shapes. Heights are measured from the ground. The safety numbers are exact: keep everything at least 3.1 m (10 ft) from overhead power lines, farther for higher voltages or if unsure, and wait 30 minutes after the last lightning or thunder before going back out. A spatial recording is not a calibrated measurement.',
  copy: F10_COPY,
};
