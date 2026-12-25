/**
 * F07 WILDLIFE AND DISTANT SOURCES — the lesson as DATA (Miking Lab 6, group
 * 2, branch lab6-g2). Words from the owner's lesson (docs/labs/miking/
 * source_text/F07-Wildlife-and-Distant-Sources-Miking-Technique.txt, "L<n>"
 * in comments only) with field_wildlife_distant/SOURCES.md §c applied and
 * logged in CORRECTIONS_LOG.md (Lab 6 · group 2): no institutional wording
 * (F07-C1); the US-park distances as examples, local rules first (F07-C2);
 * the dish–wavelength relation taught, with the threshold computed for the
 * drawn dish — little help below about c / D (F07-C3); the dish-rustle line
 * kept as practice, uncited (F07-C4).
 *
 * Owner rulings: suggested starting points; no source, brand or authority on
 * screen; safety exact in plain words; no dish gain curve (O-9 default);
 * FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom } from '../../engine/model/types.ts';
import { fieldLog, logChoice, logText } from '../shared/field/fieldLog.ts';
import { F07_MODEL } from './geometry.ts';
import { F07_PAIRS, F07_ZONES } from './model.ts';
import { F07_COPY } from './copy.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the distant source',
    goal: 'Meet a distant source as something to record: one bird, a flock, a low call far away — and the safe, permitted point you work from.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A distant source is heard from a permitted observation point, outside the animal’s setback. Choose the mic to suit the target, how it moves and what surrounds it.',
  },
  sound: {
    title: 'The target and its surroundings',
    goal: 'See how moving a few meters toward the target and away from a brook helps the call stand out from its background, and why no mic makes distance disappear. Never move past the setback.',
    credit: { scenarios: ['wl.snd.1', 'wl.snd.2', 'wl.snd.3'], note: 'Answer the three checks.' },
    takeaway: 'Your position sets the balance between the call and its background: the quietest permitted spot helps more than adding gain. A directional mic changes the balance; it never removes the distance.',
  },
  setting: {
    title: 'Before any mic',
    goal: 'Decide on the target, the purpose and a permitted observation point before setting up — and keep the animals, the trails and yourself safe.',
    credit: { scenarios: ['wl.set.1', 'wl.set.2', 'wl.set.3'], note: 'Answer the three checks.' },
    takeaway: 'Local rules come first. If an animal reacts, you are too close: back away. Use no recorded calls, playback or lures, keep the trails clear, and go indoors as soon as you hear thunder.',
  },
  microphone: {
    title: 'Shotgun, dish or wide',
    goal: 'See why a dish helps only where the wavelength is shorter than the dish, why it needs to be aimed precisely, and what a shotgun and an omni do instead.',
    credit: { scenarios: ['wl.mic.1', 'wl.mic.2', 'wl.mic.3', 'wl.rec.1'], interactive: 'dishTried', note: 'Move PITCH below and above the frequency shown at HELPS ABOVE, and answer the four checks.' },
    takeaway: 'A dish gathers mid and high frequencies at its focus while you keep it aimed. It gives little help below a frequency of about c / D (speed of sound ÷ dish width). A shotgun’s pickup gets narrower in the high frequencies, and it follows movement more easily. An omni picks up the whole place.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — a shotgun at a permitted point outside the setback ring, aimed at the call — then try the dish, the habitat mic or a wider view.',
    credit: { scenarios: ['wl.place.1', 'wl.place.2', 'wl.place.3', 'wl.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of the ring and the trail, in two different starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'The observation points here are places to begin, not rules — but always stay outside the ring. With a dish, careful aim matters most; with a shotgun, aim and a quiet position both matter.',
  },
  context: {
    title: 'Wind, live sound and surveys',
    goal: 'Protect the mic from wind before reaching for a filter, leave headroom for the strongest call, and know what live coverage and a monitoring survey each need.',
    credit: { scenarios: ['wl.ctx.1', 'wl.ctx.2', 'wl.ctx.3', 'wl.rec.3'], interactive: 'windTried', note: 'Try the layers of wind protection in the forest and in the open, and answer the four checks.' },
    takeaway: 'Foam may be enough in a sheltered forest; in the open, use fur and a basket. A dish catches the wind too. Keep the raw take and label any processing; for a survey, keep the method the same.',
  },
  twoMic: {
    title: 'A moving flock',
    goal: 'Move a flock across a field and compare a shotgun held still, a shotgun re-aimed smoothly and a wide omni — and keep a focused channel and a habitat channel apart.',
    credit: { scenarios: ['wl.two.1', 'wl.two.2', 'wl.two.3', 'wl.two.4'], interactive: 'flockScrubbed', note: 'Move the flock across the field, and answer the four checks.' },
    takeaway: 'A fixed narrow mic loses a moving flock off its axis; a smooth re-aim keeps it; a wide mic gives steadier coverage with less isolation. Keep the focused channel and the habitat channel separate, and label each one.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the aim, the position, the wind protection and the handling first. Never cross the setback ring, and never turn up the gain to get a lost target back.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a wildlife session in order, choose and justify setups for a single bird and a flock, and say what one take can and cannot prove.',
    credit: { scenarios: ['wl.prac.order', 'wl.prac.gain', 'wl.prac.setup1', 'wl.prac.setup2', 'wl.prac.3', 'wl.mix.1', 'wl.mix.2', 'wl.mix.3'], note: 'Put the session in order, answer the level check, complete both briefs, and answer the four reasoning cards. The field log is optional — it needs a real site.' },
    takeaway: 'To pass, use a permitted point outside the ring, choose the right tool for the target, aim steadily, protect the mic from the wind, leave headroom for the strongest call, and keep a log that says what is known and what is not. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: snd L3, L5–L6 · set L5–L6, L36–L38 · mic L11–L28 ·
 * place L26–L29 · ctx L30–L35 · two L28–L29 · prac L39–L46. */
const scenarios: MikingScenario[] = [
  {
    id: 'wl.snd.1',
    page: 'sound',
    prompt: 'A shotgun is aimed at a bird 26 m away. Does the bird now sound as if it were close?',
    options: ['The distance is still there', 'The tube brings it much closer', 'It will, if the gain is high enough'],
    correct: 'The distance is still there',
    explain: 'A directional mic changes the balance between the target and its surroundings; it does not make the distance disappear, and it does not amplify the target.',
    why: {
      'The tube brings it much closer': 'The tube reduces some off-axis sound; it does not bring the bird nearer.',
      'It will, if the gain is high enough': 'Gain raises the bird and everything around it together.',
    },
  },
  {
    id: 'wl.snd.2',
    page: 'sound',
    prompt: 'A brook behind you competes with the call. What helps most?',
    options: ['A permitted spot farther from the brook', 'More gain on the recorder’s input stage', 'A low-cut filter on the recorder channel'],
    correct: 'A permitted spot farther from the brook',
    explain: 'Choose the time and the position before adding gain: a quieter spot away from water improves the call against its background more than the recorder can.',
    why: {
      'More gain on the recorder’s input stage': 'Gain raises the brook as much as the call.',
      'A low-cut filter on the recorder channel': 'Running water covers a wide range of frequencies, so a filter removes little of it and may thin the call.',
    },
  },
  {
    id: 'wl.snd.3',
    page: 'sound',
    prompt: 'You hear a call you think you know. How do you write it in the log?',
    options: ['Confirmed, provisional or unknown', 'As the species you expected to hear', 'Not at all, unless an expert can check it'],
    correct: 'Confirmed, provisional or unknown',
    explain: 'Do not promise an identification from sound alone: write it as confirmed, provisional or unknown, based on the evidence you have.',
    why: {
      'As the species you expected to hear': 'Expectation is not evidence: say how sure you are.',
      'Not at all, unless an expert can check it': 'Log it either way — with the confidence you really have.',
    },
  },
  {
    id: 'wl.set.1',
    page: 'setting',
    prompt: 'An elk lifts its head and steps away as you set up. What now?',
    options: ['Back away — you are too close', 'Stay still until it settles down again', 'Move closer before it leaves'],
    correct: 'Back away — you are too close',
    explain: 'If an animal reacts to you, you are too close: back away and leave it room to move.',
    why: {
      'Stay still until it settles down again': 'It has already reacted: increase the distance.',
      'Move closer before it leaves': 'Never close the distance for a cleaner take.',
    },
  },
  {
    id: 'wl.set.2',
    page: 'setting',
    prompt: 'The bird has gone quiet. Can you play its call to bring it back?',
    options: ['No — do not use calls or lures', 'Yes — but only quietly, from far off', 'Yes — if it is a common species'],
    correct: 'No — do not use calls or lures',
    explain: 'No recorded calls, playback, lures or attractants. Wait, or come back at another time.',
    why: {
      'Yes — but only quietly, from far off': 'Even quiet playback can disturb the animal, and many sites ban it.',
      'Yes — if it is a common species': 'The rule is the same for every species.',
    },
  },
  {
    id: 'wl.set.3',
    page: 'setting',
    prompt: 'US national parks tell you to stay at least 25 yards from most wildlife. In a different park, you…',
    options: ['Follow that place’s own rules first', 'Use 25 yards wherever you happen to be', 'Use whatever distance feels safe'],
    correct: 'Follow that place’s own rules first',
    explain: 'The 25 yards is one example. Local rules come first: some parks ask for more, and US national parks tell you to stay at least 100 yards from bears and wolves.',
    why: {
      'Use 25 yards wherever you happen to be': 'It is an example, not a universal rule: check the local rules.',
      'Use whatever distance feels safe': 'The place’s rules decide, and an animal’s reaction can tell you it is too close.',
    },
  },
  {
    id: 'wl.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · What improves a call against a noisy background most?',
    options: ['A quieter permitted position', 'More gain on the input stage', 'A different file format'],
    correct: 'A quieter permitted position',
    explain: 'Position first: time and place decide the balance before any gain is added.',
    why: {
      'More gain on the input stage': 'Gain lifts the background with the call.',
      'A different file format': 'The format does not change what reaches the mic.',
    },
  },
  {
    id: 'wl.mic.1',
    page: 'microphone',
    prompt: 'Which call gets the most help from a 57 cm dish?',
    options: ['A thin, high call', 'A deep, low call', 'Both get the same'],
    correct: 'A thin, high call',
    explain: 'A high call’s wavelength is far shorter than the dish, so the bowl gathers it at the focus; below about 600 Hz for this size the dish gives little help.',
    why: {
      'A deep, low call': 'Its wavelength is longer than the dish, so the dish gives little help; the capsule hears the call directly.',
      'Both get the same': 'The help depends on how the wavelength compares with the dish’s width: the high call gets more.',
    },
  },
  {
    id: 'wl.mic.2',
    page: 'microphone',
    prompt: 'Which way does the capsule face in a parabolic dish?',
    options: ['Back toward the dish, at its focus', 'Out toward the bird, at the dish’s rim', 'Sideways, along the dish’s rim'],
    correct: 'Back toward the dish, at its focus',
    explain: 'The capsule sits at the focus facing the dish, as its maker specifies — the bowl sends the sound back to it. Never use the focus distance of a different dish.',
    why: {
      'Out toward the bird, at the dish’s rim': 'The bowl gathers the sound at the focus; the capsule faces the bowl.',
      'Sideways, along the dish’s rim': 'The capsule belongs at the focus, facing the dish, where its maker specifies.',
    },
  },
  {
    id: 'wl.mic.3',
    page: 'microphone',
    prompt: 'The dish’s “gain” at the focus is…',
    options: ['Sound concentrated by the bowl', 'Electrical gain in the capsule', 'A filter that boosts the highs'],
    correct: 'Sound concentrated by the bowl',
    explain: 'The bowl gathers sound to the focus: acoustic concentration, not preamp gain — and only where the wavelength is shorter than the dish.',
    why: {
      'Electrical gain in the capsule': 'The capsule is an ordinary mic: the bowl does the concentrating.',
      'A filter that boosts the highs': 'There is no filter: the bowl helps the highs because their wavelengths are shorter than the dish.',
    },
  },
  {
    id: 'wl.place.1',
    page: 'placement',
    prompt: 'The best-sounding spot is inside the bird’s setback ring. What now?',
    options: ['Stay outside it and aim carefully', 'Step in for one quick take only', 'Move in slowly so it does not notice'],
    correct: 'Stay outside it and aim carefully',
    explain: 'Never cross the ring for a cleaner take. Work from a permitted point outside it — aim, position and a quiet spot are your tools.',
    why: {
      'Step in for one quick take only': 'Even briefly, inside the ring is too close.',
      'Move in slowly so it does not notice': 'Moving in slowly still brings you too close: stay outside the ring.',
    },
  },
  {
    id: 'wl.place.2',
    page: 'placement',
    prompt: 'With a dish, what do you do before recording a phrase of birdsong?',
    options: ['Sweep slowly on headphones to aim', 'Raise the gain as far as it goes', 'Point it roughly toward the trees'],
    correct: 'Sweep slowly on headphones to aim',
    explain: 'A dish has a narrow beam and needs to be aimed precisely: sweep slowly, find where the call is clearest, and hold it steady through the phrase.',
    why: {
      'Raise the gain as far as it goes': 'Gain does not aim: find the clearest direction first.',
      'Point it roughly toward the trees': 'A rough aim loses the high frequencies first, so aim precisely.',
    },
  },
  {
    id: 'wl.place.3',
    page: 'placement',
    prompt: 'The bird flies to another tree as you record with a dish. What do you do?',
    options: ['Pause or re-aim between phrases', 'Boost the gain to keep it there', 'Walk after it with the dish aimed'],
    correct: 'Pause or re-aim between phrases',
    explain: 'Re-aim smoothly between phrases from where you stand — or pause. Never turn up the gain instead of re-aiming, and never step off your point while aiming.',
    why: {
      'Boost the gain to keep it there': 'Gain would only raise what the dish points at now.',
      'Walk after it with the dish aimed': 'Keep your feet planted, and watch your footing and the trail.',
    },
  },
  {
    id: 'wl.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Below about what frequency does a 57 cm dish give little help?',
    options: ['About 600 Hz', 'About 60 Hz', 'About 6 kHz'],
    correct: 'About 600 Hz',
    explain: 'The limit is where the wavelength matches the dish’s width: c / D (speed of sound ÷ dish width) ≈ 343 / 0.57 ≈ 600 Hz for this size. A dish of another size has a different limit.',
    why: {
      'About 60 Hz': 'That would need a dish about 6 m across.',
      'About 6 kHz': 'That would be a dish under 6 cm across.',
    },
  },
  {
    id: 'wl.ctx.1',
    page: 'context',
    prompt: 'You are on open grassland in a breeze with a shotgun mic in foam, and you hear low thumps. What do you do first?',
    options: ['Add fur, a basket and its suspension', 'Use a steep low-cut filter and keep recording', 'Hold the mic lower to the ground'],
    correct: 'Add fur, a basket and its suspension',
    explain: 'Foam may be enough in a sheltered forest but not on windy open ground: add fur, a basket and its suspension, and secure the cable so it does not rub.',
    why: {
      'Use a steep low-cut filter and keep recording': 'It may cut a real low call along with the rumble — protect first, and note any filter.',
      'Hold the mic lower to the ground': 'Lowering the mic does not solve it: the capsule needs protection.',
    },
  },
  {
    id: 'wl.ctx.2',
    page: 'context',
    prompt: 'For a nature film, after cleaning up a call, you keep…',
    options: ['The raw take, and a labeled cleaned copy', 'Only the cleaned copy, kept as the original', 'Only the loudest part of the call'],
    correct: 'The raw take, and a labeled cleaned copy',
    explain: 'Keep the unaltered original; label any processed version, and note the place and the species, or say that you are not sure which species it is.',
    why: {
      'Only the cleaned copy, kept as the original': 'A processed copy is not the original: keep both, labeled.',
      'Only the loudest part of the call': 'The whole raw take keeps the context and the evidence.',
    },
  },
  {
    id: 'wl.ctx.3',
    page: 'context',
    prompt: 'A survey compares two sites. What must stay the same?',
    options: ['The mic, settings, placement and method', 'Only the time of day of the two visits', 'Nothing, if both takes sound good'],
    correct: 'The mic, settings, placement and method',
    explain: 'For a comparison, keep the mic and its settings, its height, its orientation and the schedule the same, and log the dates and the weather the same way, as the method asks.',
    why: {
      'Only the time of day of the two visits': 'Time matters — so do the mic, the settings and the method.',
      'Nothing, if both takes sound good': 'Good sound does not make a fair comparison: the method must match.',
    },
  },
  {
    id: 'wl.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · You hear thunder while recording birds singing at dawn. What do you do?',
    options: ['Get inside a safe place at once', 'Finish the phrase first, then leave', 'Shelter under the tallest tree'],
    correct: 'Get inside a safe place at once',
    explain: 'Go into a substantial building or a hard-topped vehicle at once, and wait 30 minutes after the last lightning or thunder.',
    why: {
      'Finish the phrase first, then leave': 'A recording is never a reason to stay out.',
      'Shelter under the tallest tree': 'A tree is not shelter from lightning.',
    },
  },
  {
    id: 'wl.two.1',
    page: 'twoMic',
    prompt: 'A flock crosses fast and wide. Is a shotgun easier to use here than a dish?',
    options: ['Yes — its wider angle copes better', 'No — a dish follows a flock better', 'No — neither can follow a flock'],
    correct: 'Yes — its wider angle copes better',
    explain: 'A shotgun has a wider useful angle than a dish, so it copes better with fast, wide movement. Re-aim smoothly with your feet planted.',
    why: {
      'No — a dish follows a flock better': 'A dish’s narrow beam loses birds that move fast across a wide area: aiming it precisely at them is hard.',
      'No — neither can follow a flock': 'With your feet planted, you can re-aim a shotgun mic smoothly and follow a flock well.',
    },
  },
  {
    id: 'wl.two.2',
    page: 'twoMic',
    prompt: 'You hold a shotgun mic still, and a flock crosses its axis. What happens to the sound of the flock?',
    options: ['Strong on the axis, then it fades', 'Even, from one side to the other', 'Louder as it leaves the axis'],
    correct: 'Strong on the axis, then it fades',
    explain: 'As the flock leaves the axis, the level falls and the tone changes. Note where it crosses the edge of the useful angle.',
    why: {
      'Even, from one side to the other': 'Only an omni’s level depends on distance alone; a shotgun also gets quieter off its axis.',
      'Louder as it leaves the axis': 'Off the axis a shotgun hears less, not more.',
    },
  },
  {
    id: 'wl.two.3',
    page: 'twoMic',
    prompt: 'You record the bird with a shotgun mic and the habitat with an omni. How do you keep the two recordings?',
    options: ['As two labeled channels', 'Mixed into one channel right away', 'The omni deleted later on'],
    correct: 'As two labeled channels',
    explain: 'They are two paths with two jobs: label each, blend later if the scene needs it, and keep the raw focused take.',
    why: {
      'Mixed into one channel right away': 'Mixing them right away leaves you no choice later — and the two mics hear different things.',
      'The omni deleted later on': 'The habitat channel may be what the scene needs: keep it labeled.',
    },
  },
  {
    id: 'wl.two.4',
    page: 'twoMic',
    prompt: 'The flock leaves the beam mid-phrase. What do you avoid?',
    options: ['Turning the gain up to keep it', 'Pausing until it comes back', 'Moving to another permitted spot'],
    correct: 'Turning the gain up to keep it',
    explain: 'When the flock is off the beam, more gain only raises whatever is now on the axis. Pause, re-aim between phrases, or move to another permitted point.',
    why: {
      'Pausing until it comes back': 'Pausing is a fair choice.',
      'Moving to another permitted spot': 'That is a fair choice, if the spot is permitted and safe.',
    },
  },
  {
    id: 'wl.prac.gain',
    page: 'practice',
    prompt: 'How do you set the level for a bird recording?',
    options: ['For the strongest likely call', 'For the quietest note heard', 'At one fixed setting each time'],
    correct: 'For the strongest likely call',
    explain: 'Listen for the strongest likely call or transient and leave headroom; there is no one safe setting for every animal and distance.',
    why: {
      'For the quietest note heard': 'The next strong call would clip.',
      'At one fixed setting each time': 'Each animal, recorder and distance is different.',
    },
  },
  {
    id: 'wl.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a wide habitat channel?',
    options: ['The surroundings matter to the scene', 'More channels will sound better', 'The focused take is too quiet'],
    correct: 'The surroundings matter to the scene',
    explain: 'A habitat channel is worth adding when the surroundings matter to the finished piece. Label it as habitat.',
    why: {
      'More channels will sound better': 'More channels are more to manage: add one for a reason.',
      'The focused take is too quiet': 'You correct a low level with position and gain, not with another channel.',
    },
  },
  {
    id: 'wl.mix.1',
    page: 'practice',
    prompt: 'You point a 57 cm dish at a large animal making a low rumble. What do you expect?',
    options: ['Little help from the dish', 'A strong boost of the rumble', 'Silence from the capsule'],
    correct: 'Little help from the dish',
    explain: 'The rumble’s wavelength is longer than the dish, so the dish gives little help; the capsule still hears it directly. A shotgun or a wide mic may serve better.',
    why: {
      'A strong boost of the rumble': 'Long wavelengths are not gathered by a small dish.',
      'Silence from the capsule': 'The capsule still hears the sound directly — just without the dish’s help.',
    },
  },
  {
    id: 'wl.mix.2',
    page: 'practice',
    prompt: 'One clear call is on the recording. What does it prove?',
    options: ['That a call happened then', 'How many birds there were', 'That none called elsewhere'],
    correct: 'That a call happened then',
    explain: 'A single clear call proves that one call was captured. It does not prove how many birds there were, exactly how far away the call was, or that none called elsewhere.',
    why: {
      'How many birds there were': 'One call cannot count the birds.',
      'That none called elsewhere': 'You need a structured survey to show that none called elsewhere.',
    },
  },
  {
    id: 'wl.mix.3',
    page: 'practice',
    prompt: 'You record one take with a dish and one with a shotgun on the same day. Which tool is better?',
    options: ['It depends on the call and the conditions', 'The dish, whatever the call and the day', 'The shotgun, whatever the call and the day'],
    correct: 'It depends on the call and the conditions',
    explain: 'Two uncontrolled takes cannot prove one tool better in general: the call, the movement and the day decide.',
    why: {
      'The dish, whatever the call and the day': 'A dish suits a high call from one spot — not a flock or a low rumble.',
      'The shotgun, whatever the call and the day': 'A shotgun suits movement — a dish may beat it on a fixed high call.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'wl.sym.dull',
    observation: 'The dish take sounds dull and distant',
    firstChecks: 'The aim — sweep on headphones for the clearest direction — and the capsule at the maker’s focus.',
    options: ['The aim and the capsule at its focus', 'More gain on the recorder’s input channel', 'A brighter EQ setting at once'],
    correct: 'The aim and the capsule at its focus',
    explain: 'A small aim error loses the high frequencies first; a capsule off its focus loses the dish’s help. Aim precisely, and mount the capsule as its maker specifies.',
    why: { 'More gain on the recorder’s input channel': 'Gain raises everything, dull or not.', 'A brighter EQ setting at once': 'EQ cannot replace a precise aim.' },
  },
  {
    id: 'wl.sym.wind',
    observation: 'Low thumps come and go with the gusts',
    firstChecks: 'The wind protection — fur, a basket and its suspension — and a more sheltered permitted spot; the dish as a surface in the wind.',
    options: ['Protection and a sheltered spot', 'A low-cut filter on its own', 'Moving nearer the animal'],
    correct: 'Protection and a sheltered spot',
    explain: 'Protect the capsule first; a filter may remove a real low call. A dish is a large surface in the wind too.',
    why: { 'A low-cut filter on its own': 'It can cut a real low call along with the rumble.', 'Moving nearer the animal': 'Moving closer does not stop wind, and it may disturb the animal.' },
  },
  {
    id: 'wl.sym.lost',
    observation: 'The bird keeps fading in and out of the take',
    firstChecks: 'Whether it is moving off the beam — re-aim between phrases, or a shotgun or wider mic for a moving bird.',
    options: ['Its movement off the beam', 'The recorder’s battery', 'The cable’s length'],
    correct: 'Its movement off the beam',
    explain: 'A moving bird leaves a narrow beam: re-aim smoothly between phrases, or use a mic with a wider pickup.',
    why: { 'The recorder’s battery': 'The battery has nothing to do with where the bird is.', 'The cable’s length': 'Length does not make a call fade in and out.' },
  },
  {
    id: 'wl.sym.handling',
    observation: 'Rubs and clicks from the grip during the take',
    firstChecks: 'The suspension, the grip and the cable — and a steady hold through the phrase.',
    options: ['Suspension, grip and cable', 'A mic with a narrower pickup', 'A louder bird to cover it'],
    correct: 'Suspension, grip and cable',
    explain: 'Handling noise travels up the grip: use the suspension, secure the cable and hold steady during a phrase.',
    why: { 'A mic with a narrower pickup': 'Narrower pickup does not stop handling noise.', 'A louder bird to cover it': 'You cannot make a bird louder — and should not try.' },
  },
  {
    id: 'wl.sym.hiss',
    observation: 'A quiet call is buried in hiss',
    firstChecks: 'A quieter, closer permitted position and a low-noise mic and recorder — before more gain.',
    options: ['Position and low-noise gear first', 'Maximum gain on the recorder input', 'Stepping just inside the ring'],
    correct: 'Position and low-noise gear first',
    explain: 'Raising the gain also raises the mic’s own noise and the background noise; a better permitted position and quieter gear help more.',
    why: { 'Maximum gain on the recorder input': 'It raises the hiss with the call.', 'Stepping just inside the ring': 'Never cross the ring, not even by a step.' },
  },
  {
    id: 'wl.sym.reacts',
    observation: 'The animal keeps looking toward you',
    firstChecks: 'Your distance — back away; it is reacting to you.',
    options: ['Your distance: back away', 'The dish’s color', 'The recorder’s settings'],
    correct: 'Your distance: back away',
    explain: 'If an animal reacts to you, you are too close. Increase the distance and let it behave naturally.',
    why: { 'The dish’s color': 'Distance first — the animal is reacting to you being there.', 'The recorder’s settings': 'Settings do not disturb animals; your presence does.' },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'wl.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a wildlife session in the order you would do them.',
    steps: [
      { text: 'Check the rules, the setbacks and the weather for the site', early: 'Start with what is permitted and safe.' },
      { text: 'Choose a permitted point outside the ring, away from noise', early: 'Choose the point once you know the rules.' },
      { text: 'Mount the capsule as the maker says; fit wind protection', early: 'Set up once the point is chosen.' },
      { text: 'Find the target by ear, then aim on headphones', early: 'Aim once the mic is ready.' },
      { text: 'Set levels for the strongest call; record steadily', early: 'Record once the mic is aimed and the level is safe.' },
      { text: 'Log the take, the conditions and how sure you are of the ID', early: 'Log once there is a take.' },
    ],
    explain: 'A sensible order: rules and safety, a permitted point, the mic mounted and protected, the aim, the level, then an honest log.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'wl.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · One bird calling from a fixed perch in sheltered woods, for a sound library. The bird’s setback ring does not reach the trail.',
    setups: [
      { id: 'a', label: 'A dish from outside the ring, aimed by sweeping on headphones', ok: true, power: 'phantom', feedback: 'A suggested starting point: a dish helps most with a high call from one fixed direction.' },
      { id: 'b', label: 'A shotgun in a basket from outside the ring, aimed at the call', ok: true, power: 'phantom', feedback: 'A fair choice: a shotgun is compact and easy to aim, and it reduces some off-axis sound in the high frequencies.' },
      { id: 'c', label: 'A dish set up inside the ring for more level', ok: false, power: 'phantom', feedback: 'Never cross the ring for a cleaner take.' },
      { id: 'd', label: 'A shotgun and recorded calls to keep it singing', ok: false, power: 'phantom', feedback: 'Use no playback, calls or lures here — many sites ban them.' },
      { id: 'e', label: 'A dish on the trail, for the best line of sight', ok: false, power: 'phantom', feedback: 'Keep tripods and dishes off the trails.' },
    ],
    reasons: [
      { id: 'r.ring', label: 'The point is outside the setback ring', role: 'required', feedback: 'Say whether you stand outside the ring.' },
      { id: 'r.tool', label: 'The tool suits a fixed, high call', role: 'required', feedback: 'Say why this tool suits the call.' },
      { id: 'r.log', label: 'The log says how sure you are of the ID', role: 'optional', feedback: 'A fair reason for a library take.' },
      { id: 'r.gain', label: 'The dish adds electrical gain', role: 'wrong', feedback: 'A dish concentrates sound acoustically — it is not electrical gain.' },
    ],
    explain: 'More than one setup passes. What counts is the reasoning: a place outside the ring, a tool that suits the call, and an honest log.',
  },
  {
    id: 'wl.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A flock crossing open grassland in a breeze, for a nature documentary.',
    setups: [
      { id: 'a', label: 'A shotgun in fur and a basket, re-aimed smoothly, feet planted', ok: true, power: 'phantom', feedback: 'A suggested starting point: re-aimed smoothly, a shotgun can follow fast, wide movement.' },
      { id: 'b', label: 'A wide stereo pair in fur and baskets, plus notes on the flight', ok: true, power: 'phantom', feedback: 'A fair choice: steady coverage of the group and the place around it.' },
      { id: 'c', label: 'A dish held on the middle of the field', ok: false, power: 'phantom', feedback: 'A dish’s narrow beam loses birds that move fast across a wide area.' },
      { id: 'd', label: 'A shotgun in bare foam, with a filter for the wind', ok: false, power: 'phantom', feedback: 'Foam is not enough in the open; a filter cannot rescue a take that the wind has spoiled.' },
      { id: 'e', label: 'Walk after the flock with the mic aimed', ok: false, power: 'phantom', feedback: 'Keep your feet planted, and watch the ground and the trail, not just the birds.' },
    ],
    reasons: [
      { id: 'r.move', label: 'The pickup copes with fast, wide movement', role: 'required', feedback: 'Say how the tool handles a moving group.' },
      { id: 'r.wind', label: 'The protection suits open ground', role: 'required', feedback: 'Open grassland needs more than foam.' },
      { id: 'r.habitat', label: 'A habitat channel, labeled, if the place matters', role: 'optional', feedback: 'A fair reason.' },
      { id: 'r.zoom', label: 'The mic zooms in on the flock', role: 'wrong', feedback: 'No mic is a zoom lens for sound.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: a pickup that copes with movement, protection for open ground, and feet planted.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you move LISTEN AT: will a few meters toward the bird make its call sound close?', options: ['No — still far', 'Yes — very close', 'Only with more gain'], after: 'Now move LISTEN AT toward the bird and back, and watch SINCE THE START.' },
  microphone: { prompt: 'Before you move anything: which pitch does a 57 cm dish help most?', options: ['A high call', 'A low rumble', 'All the same'], after: 'Now move PITCH and watch the rays reach the focus — or not.' },
  placement: { prompt: 'Predict: you swing a dish 10° off the bird. What goes first?', options: ['The high frequencies', 'The low frequencies', 'Nothing'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'On open grassland in a breeze, is a foam windscreen enough?', options: ['Usually not', 'Yes, it is enough', 'Only at dawn'], after: 'Now add the layers with COVER and change SITE.' },
  twoMic: { prompt: 'You hold a shotgun mic still while a flock flies past. What happens to the flock’s sound off the mic’s axis?', options: ['It fades', 'It grows', 'No change'], after: 'Now drag SOURCE and compare FIXED, FOLLOWED and OMNI.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'wl.q.1',
    covers: 'setting',
    critical: true,
    prompt: 'An animal reacts to you. What does it mean?',
    options: ['You are too close: back away', 'It is curious: keep on going', 'It is calm: move closer'],
    correct: 'You are too close: back away',
    explain: 'If an animal reacts to your presence, you are too close: back away.',
    why: { 'It is curious: keep on going': 'A reaction means too close.', 'It is calm: move closer': 'A reaction means too close; closing in disturbs it more.' },
  },
  {
    id: 'wl.q.2',
    covers: 'setting',
    critical: true,
    prompt: 'Can you play a call to attract a bird?',
    options: ['No: many sites ban it', 'Quietly, if it is rare', 'Once, to start it singing'],
    correct: 'No: many sites ban it',
    explain: 'No recorded calls, playback, lures or attractants.',
    why: { 'Quietly, if it is rare': 'Not at any level, and not for any species. Many sites ban it.', 'Once, to start it singing': 'No, not even once. Many sites ban it.' },
  },
  {
    id: 'wl.q.3',
    covers: 'sound',
    prompt: 'Does a shotgun make a far bird sound near?',
    options: ['No: the distance stays', 'Yes: it brings the bird closer', 'No, but a dish does'],
    correct: 'No: the distance stays',
    explain: 'A directional mic changes the balance between the bird and its surroundings; it does not make the distance disappear.',
    why: { 'Yes: it brings the bird closer': 'It changes the balance, not the distance.', 'No, but a dish does': 'A dish concentrates sound — the distance is still there.' },
  },
  {
    id: 'wl.q.4',
    covers: 'sound',
    prompt: 'What helps a call against a brook most?',
    options: ['A quieter permitted spot', 'More gain on the input stage', 'A brighter EQ setting'],
    correct: 'A quieter permitted spot',
    explain: 'Choose the time and the place first, before you add any gain.',
    why: { 'More gain on the input stage': 'It raises the brook too.', 'A brighter EQ setting': 'EQ changes the call and the brook together; position changes the balance between them.' },
  },
  {
    id: 'wl.q.5',
    covers: 'setting',
    prompt: 'You hear thunder. Where do you go?',
    options: ['A substantial building or hard-topped car', 'Under a big tree that is close by', 'Into a rain shelter right beside you'],
    correct: 'A substantial building or hard-topped car',
    explain: 'Go into a substantial building or a hard-topped vehicle at once, and wait 30 minutes after the last lightning or thunder.',
    why: { 'Under a big tree that is close by': 'A tree is not shelter from lightning.', 'Into a rain shelter right beside you': 'Rain shelters are not safe in lightning.' },
  },
  {
    id: 'wl.q.6',
    covers: 'sound',
    prompt: 'How do you log an identification (ID) from sound alone?',
    options: ['Say how sure you are', 'As certain, each time', 'Leave it out'],
    correct: 'Say how sure you are',
    explain: 'Write it as confirmed, provisional or unknown, based on the evidence you have.',
    why: { 'As certain, each time': 'Sound alone may not be certain: say how sure you are.', 'Leave it out': 'Log it, and say how sure you are.' },
  },
];

export const F07_LESSON: Lesson = {
  id: 'F07',
  labId: 'field',
  title: 'Wildlife and Distant Sounds',
  subtitle: 'From a permitted point outside the animal’s setback (keep-away) distance: a shotgun aimed at the call, a dish for one high-pitched call, a wider pickup for a group',
  noun: { one: 'distant source', many: 'distant sources', about: 'recording wildlife and other distant sounds from a safe, permitted place', subject: 'distant source' },
  model: F07_MODEL,
  micTypeIds: ['shotgunShort', 'dishMic', 'arrOmni', 'arrCard'],
  zones: F07_ZONES,
  setupPairs: F07_PAIRS,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A wildlife call or another distant sound that comes from one direction, heard from a safe and permitted observation point: one bird in a canopy, a flock crossing a field, a low call far away.', src: 'LESSON-F07' },
    { title: 'DISTANCE STAYS', text: 'A directional mic or a dish changes the balance between the target and its surroundings — at the frequencies it can affect. It never makes the distance disappear.', src: 'CORNELL-MIC' },
    { title: 'THE ANIMAL FIRST', text: 'Local rules decide the setback, which is how far you must stay from the animal. As one example, US national parks ask for 25 yards from most wildlife and 100 yards from bears and wolves. If an animal reacts, you are too close.', src: 'NPS-WILD' },
    { title: 'WHAT THIS LAB DRAWS', text: 'Three illustrated sites with the setback rings drawn, a 57 cm dish in its true shape, and birds and mics drawn larger than life on the plans so you can find them.', src: 'LESSON-F07' },
  ],
  sound: {
    stages: [
      { title: 'The call', text: 'The target’s sound, from one direction.' },
      { title: 'The surroundings', text: 'Water, wind, leaves and roads arriving from everywhere.' },
      { title: 'The balance', text: 'Position and pickup choose how the two compare.' },
    ],
    attack: 'The call arrives from one direction.',
    body: 'The surroundings arrive from everywhere.',
    head: { diameterMm: 0, rods: 0, label: 'the call', strikeSrc: 'LESSON-F07' },
  },
  setting: {
    items: [
      { id: 'ring', label: 'the setback ring', short: 'RING', note: 'Local rules come first. If an animal reacts, you are too close.', prov: { kind: 'sourced', src: 'NPS-WILD', quote: 'If animals react to your presence you are too close' }, tag: 'SETBACK', scene: 'all' },
      { id: 'trail', label: 'trails and roads', short: 'TRAILS', note: 'Tripods, poles and dishes stay off them.', prov: { kind: 'sourced', src: 'LESSON-F07', quote: 'Keep tripods, poles and dishes out of roads, trails and public circulation (L38)' }, tag: 'KEEP CLEAR', scene: 'all' },
    ],
    stage: 'LIVE: use an approved, secure mount and weather protection, and route the mic only to the feeds that need it. A narrow beam that moves makes the level jump.',
    studio: 'LIBRARY OR FILM: keep the raw take of the target, log the species and how sure you are of it, and record the habitat separately if needed.',
  },
  diagnostic,
  practice: {
    task: 'Choose setups for a single bird and a flock, and say what one take can and cannot prove. If you have permission at a real site and keep the required distance from the animals, you can keep a field log on the OBSERVATION SHEET in the next step, Mixed review.',
    fields: fieldLog([logText('target', 'Target, its ID and how sure you are (confirmed, provisional, unknown)'), logText('setback', 'Distance kept, the local rule, and the animal’s behavior'), logChoice('tool', 'Pickup', ['Shotgun', 'Parabolic dish', 'Omni or cardioid', 'Stereo pair', 'Fixed recorder'])]),
  },
  unknowns: [
    { text: 'The sites — the woodland edge, the brook, the meadow and its hedgerow, the far animal — and their ranges (26 m, about 30 m, 70 m) are drawings; the 25-yard rings are the sourced example.', dims: [] },
    { text: 'The 57 cm dish’s focus at 0.36·D (205 mm) is derived from one maker’s ratio; its handle (150 mm) and the capsule ahead of the focus (60 mm) are drawing defaults.', dims: [] },
    { text: 'The beam per frequency band is drawn from an aperture’s spread (about λ / D) — an illustrative picture, never a number; no dish gain curve is drawn (O-9).', dims: [] },
    { text: 'The mic height (1.5 m), the observation box and the flock’s speed (about 8 m/s) — drawing defaults.', dims: [] },
  ],
  live: { wedges: [] },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — possible starting points and ideas to consider, not rules. Every animal, place and day is different: respect the local rules, move only within what is permitted, experiment, and trust your ears and the place around you. Experimentation is encouraged. The lab is silent and draws a simplified picture: illustrated sites, birds and mics drawn larger than life on the plans, textbook patterns, each source as a point in open air, and the dish’s beam as an illustrative shape. The frequency where the dish starts to help is worked out for the dish drawn — a dish of another size has a different one.',
  copy: F07_COPY,
};
