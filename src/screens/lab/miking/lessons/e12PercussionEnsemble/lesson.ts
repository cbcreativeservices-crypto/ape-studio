/**
 * E12 PERCUSSION ENSEMBLES — the lesson as DATA (the 2026-10-07 journey).
 * Words from the owner's lesson (docs/labs/miking/source_text/Percussion-
 * Ensembles-Miking-Technique.txt; "L<n>" in comments only); research in
 * docs/labs/miking/percussion_ensemble/ and the Lab 1–2 instrument lessons;
 * corrections G5-E12-* in CORRECTIONS_LOG.md (the institutional wording →
 * "suggested starting point" / "suggested trial"; the near-coincident pair
 * named for what it is). Suggested starting points; no
 * sources on screen; FULLY SILENT.
 */
import type { DiagnosticItem, LessonPages, MikingScenario, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { EnsembleLesson } from '../shared/ensemble/ensembleData.ts';
import { abHole, BRAND_REASON, ensembleWords, hearingCheck, msMono, noThreeToOne, ortfFixed, PAIR_REASON, POWER_REASON, SAFE_REASON, SPOTS_REASON, supportNeed } from '../shared/ensemble/ensembleItems.ts';
import { lab5Worksheet } from '../shared/ensemble/worksheet.ts';
import { E12_MODEL, E12_PLACE, E12_SEATS, E12_SETUPS, E12_WEDGES, E12_ZONES, TR_C } from './geometry.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet a percussion ensemble in brief — hand drums, mallet keyboards, small percussion, timpani and concert drums at their stations — and see where each instrument’s sound leaves it.',
    credit: { scenarios: ['pe.meet.1', 'pe.meet.2', 'pe.meet.3'], note: 'Answer the three checks on where the sound comes from.' },
    takeaway: 'A percussion ensemble is an extended source: the sound comes from the heads of the drums, the bars and tubes of the mallet keyboards, both faces of the cymbals, and the shakers wherever they move. A mic that favors one cymbal or one end of a marimba misrepresents the group.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real setups drawn on the stations — one main mic, a main pair, the pair with two supports, and a pair over the marimba, plus area mics for a group in two rows. Then learn what to settle before any mic goes up.',
    credit: { scenarios: ['pe.set.1', 'pe.set.2', 'pe.hear'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Rehearse the balance acoustically first; make a stage plot with every station, instrument change and walking route. Start with one main pickup; add as few supports as you can, each for a problem you can name.',
  },
  microphone: {
    title: 'Choose the microphones',
    goal: 'Compare a single main mic, coincident, near-coincident and spaced pairs and M/S by what they do — and choose supports by their pattern and the movement they must cover.',
    credit: { scenarios: ['pe.mic.1', 'pe.ortf', 'pe.ms', 'pe.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'Choose the main pickup for the perspective and the room; check every array in mono. Check each device for overload on the strongest accent: mic, adapter, preamp and converter.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and move the main array yourself — closer, farther, higher — and see what changes between the front and back instruments and across the width.',
    credit: { scenarios: ['pe.place.1', 'pe.place.2', 'pe.31', 'pe.rec.2'], interactive: 'twoZones', note: 'Rest the array’s center, clear of the players, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Move the complete array to change the direct-to-room ratio and the front–back balance. Raising it changes which parts of the instruments it hears most, and that is not always a better blend. Compare at a consistent, moderate level.',
  },
  context: {
    title: 'Live sound and recording',
    goal: 'Turn the conga mic so its rejection (where it hears least) faces a floor wedge — and decide what really needs reinforcing.',
    credit: { scenarios: ['pe.ctx.1', 'pe.ctx.2', 'pe.ctx.studio', 'pe.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: turn the conga mic (or change its pattern) until its rejection faces the wedge. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Reinforce missing detail or balance, not every loud instrument. On a loud stage, use close directional mics, and use each mic’s real polar diagram to place the monitors. If you use stereo, make sure it still serves listeners off the center.',
  },
  twoMic: {
    title: 'The main pair and a support',
    goal: 'The main pair and the conga mic: see how much earlier the support hears the drums, what polarity changes and what it does not, and judge the sum in mono.',
    credit: { scenarios: ['pe.two.0', 'pe.two.1', 'pe.two.2'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the three checks.' },
    takeaway: 'One strike reaching several mics at different times changes the attack and tone. Change position, angle or the support’s level first; never align every spot to one strike by reflex.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to its likely cause and the first change to try.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check placement and coverage before gain. Look at the acoustic balance, the register a mic favors, the mic’s distance and angle to metal instruments, the supports’ overlap, the gain stage that clips, the open channels, and anything touching a stand.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a percussion setup in order, choose and justify a setup for each of two briefs, and say when to add a support.',
    credit: { scenarios: ['pe.prac.order', 'pe.prac.gain', 'pe.prac.setup1', 'pe.prac.setup2', 'pe.prac.3', 'pe.need', 'pe.hole', 'pe.mix.1'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The worksheet is optional.' },
    takeaway: 'Rehearse the balance, plot the stage and the movement, set gain on the strongest accent, establish one main pickup, add as few supports as you can, each for a problem you can name — and keep the essential parts audible from the quietest moment to the loudest.',
  },
};

/* THE CHECKS. Lesson refs (comments only): meet L13–L14, L50 · set L15, L54–L56, L61 · mic L42–L44 · place L39–L40 · ctx L59–L61 · two L63–L64 · prac L91–L98. */
const scenarios: MikingScenario[] = [
  {
    id: 'pe.meet.1',
    page: 'meet',
    prompt: 'A mic sits close over one end of the marimba. What does it misrepresent?',
    options: ['The rest of the keyboard’s range', 'Nothing: the marimba is one source', 'Only the player’s mallet noise'],
    correct: 'The rest of the keyboard’s range',
    explain: 'A long keyboard is an extended source: a close mic favors the bars nearest it. Play low, middle and high registers at comparable dynamics and move the mics until no bars disappear.',
    why: {
      'Nothing: the marimba is one source': 'A concert marimba can be over two meters long: each end is a different distance from the mic.',
      'Only the player’s mallet noise': 'It hears the notes too — mostly those nearest it.',
    },
  },
  {
    id: 'pe.meet.2',
    page: 'meet',
    prompt: 'Where does part of a conga’s deep sound come out?',
    options: ['The open lower end, near the floor', 'The tuning lugs all along the shell', 'Only the very center of the head'],
    correct: 'The open lower end, near the floor',
    explain: 'The hands strike the heads, and the open bottom lets out a deeper part of the sound. Add a support mic near the open bottom only if the music needs it.',
    why: {
      'The tuning lugs all along the shell': 'The lugs hold the head; the sound leaves the head and the open end.',
      'Only the very center of the head': 'The whole head moves, and the open end radiates too.',
    },
  },
  {
    id: 'pe.meet.3',
    page: 'meet',
    prompt: 'If you plan one channel for each player, why might you miss some sources?',
    options: ['One player may play several stations', 'Percussionists play only one instrument', 'Quiet instruments need no channel at all'],
    correct: 'One player may play several stations',
    explain: 'Players change instruments and some stations sound at once — a roll continuing while another instrument is struck. Plan for the sources sounding together, not an average moment.',
    why: {
      'Percussionists play only one instrument': 'Many move between several stations in one piece.',
      'Quiet instruments need no channel at all': 'The quietest part may be the one that most needs help.',
    },
  },
  {
    id: 'pe.set.1',
    page: 'setups',
    prompt: 'A loud metal part covers a quiet shaker. What do you try first?',
    options: ['Move the metal away, if the players agree', 'Turn the shaker’s own close mic up more', 'Cut the metal’s high end with EQ'],
    correct: 'Move the metal away, if the players agree',
    explain: 'Rehearse the balance acoustically before placing mics: moving a loud metal source away from a quiet shaker can do more than raising a mic that hears both. Agree on changes with the performers.',
    why: {
      'Turn the shaker’s own close mic up more': 'That mic hears the metal too — both come up.',
      'Cut the metal’s high end with EQ': 'EQ dulls the metal everywhere without uncovering the shaker.',
    },
  },
  {
    id: 'pe.set.2',
    page: 'setups',
    prompt: 'One player moves between three stations. Where do you start?',
    options: ['Watch the whole choreography first', 'One close mic on each instrument at once', 'Ask the player to stay at one station'],
    correct: 'Watch the whole choreography first',
    explain: 'Have the player demonstrate the reaches, turns, pedals and transitions; place area mics around the useful playing zones, then a dedicated mic only where a source stays poorly covered.',
    why: {
      'One close mic on each instrument at once': 'That adds channels before you know what is covered.',
      'Ask the player to stay at one station': 'The music decides the stations; the mics follow the player.',
    },
  },
  hearingCheck('pe', 'setups', 'close percussion strikes'),
  {
    id: 'pe.mic.1',
    page: 'microphone',
    prompt: 'Which main pair relies on level differences, with almost no time differences?',
    options: ['An X/Y pair, capsules together', 'A pair of omni mics spaced apart', 'A 17 cm, 110° pair of mics'],
    correct: 'An X/Y pair, capsules together',
    explain: 'With the capsules as nearly coincident as practical, the X/Y pair minimizes arrival-time differences: its picture comes from the level differences between two angled cardioids.',
    why: {
      'A pair of omni mics spaced apart': 'Spacing adds time differences — its main cue.',
      'A 17 cm, 110° pair of mics': 'Near-coincident: it uses time and level differences.',
    },
  },
  ortfFixed('pe', 'microphone'),
  msMono('pe', 'microphone'),
  {
    id: 'pe.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Why can a close mic over a cymbal sound harsh?',
    options: ['Up close it hears mostly the attack', 'Cymbals are far too quiet for close mics', 'Its pattern changes near loud metal'],
    correct: 'Up close it hears mostly the attack',
    explain: 'Up close, a mic hears mostly the attack from the nearest part of the cymbal, colored by the mic’s own on-axis response. Increase the distance or change the angle, keeping the part audible.',
    why: {
      'Cymbals are far too quiet for close mics': 'They are loud; the closeness is the problem.',
      'Its pattern changes near loud metal': 'Loud metal does not change the mic’s pattern. The distance and angle change what the mic hears.',
    },
  },
  {
    id: 'pe.place.1',
    page: 'placement',
    prompt: 'In the main pair, the back row sounds too quiet next to the front row. What do you change first?',
    options: ['Move the whole array: higher or back', 'Add a close mic on each back-row drum', 'Turn the back row up with the faders'],
    correct: 'Move the whole array: higher or back',
    explain: 'Move the complete array to change the front–back balance and the direct-to-room ratio — then listen, at a consistent level. Raising it is not always a better blend: compare.',
    why: {
      'Add a close mic on each back-row drum': 'Adding supports first only hides the placement problem and adds more overlap.',
      'Turn the back row up with the faders': 'There is no back-row fader on a main pair.',
    },
  },
  {
    id: 'pe.place.2',
    page: 'placement',
    prompt: 'You compare two array positions. How do you keep it fair?',
    options: ['The same passage, at matched level', 'The louder position, since it sounds best', 'Different passages, to hear more of each'],
    correct: 'The same passage, at matched level',
    explain: 'Evaluate at a consistent, moderate monitoring level so that one position does not win just because it is louder.',
    why: {
      'The louder position, since it sounds best': 'Louder tends to sound better at first — an unfair test.',
      'Different passages, to hear more of each': 'Different music changes the balance; compare like with like.',
    },
  },
  noThreeToOne('pe', 'placement'),
  {
    id: 'pe.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Quiet instruments sit at the edges of a wide image. What do you check?',
    options: ['That they stay audible at the edges', 'That they are panned dead center', 'Nothing: a wider picture helps them more'],
    correct: 'That they stay audible at the edges',
    explain: 'A wide image can make it clear where each instrument sits, but width is a production decision: check that quiet instruments at the edges do not become too soft.',
    why: {
      'That they are panned dead center': 'The array places them; check their level where they are.',
      'Nothing: a wider picture helps them more': 'Width can leave them too soft.',
    },
  },
  {
    id: 'pe.ctx.1',
    page: 'context',
    prompt: 'Live, the timpani already reach the audience well. What do you reinforce?',
    options: ['The missing detail, not the timpani', 'The timpani first, as the loudest', 'Each instrument by the same amount'],
    correct: 'The missing detail, not the timpani',
    explain: 'First find what already reaches the audience; reinforce missing detail or balance rather than automatically amplifying every loud instrument.',
    why: {
      'The timpani first, as the loudest': 'They already carry; reinforcement is for what does not.',
      'Each instrument by the same amount': 'That raises the loud ones and the spill too.',
    },
  },
  {
    id: 'pe.ctx.2',
    page: 'context',
    prompt: 'Stereo reinforcement: an essential bell part sits in one speaker only. Is that a problem?',
    options: ['Listeners off center may lose it', 'It is fine: stereo sounds wider to everyone', 'It is fine: everyone sits in the middle'],
    correct: 'Listeners off center may lose it',
    explain: 'Stereo reinforcement must serve listeners away from the center: avoid putting an essential instrument only in one loudspeaker feed.',
    why: {
      'It is fine: stereo sounds wider to everyone': 'Width does not help a listener far from that speaker.',
      'It is fine: everyone sits in the middle': 'Most of the audience sits off the center line.',
    },
  },
  {
    id: 'pe.ctx.studio',
    page: 'context',
    prompt: 'STUDIO · A quiet recital recording. Where do you start?',
    options: ['The main array alone, then spots if needed', 'A close mic on each instrument first', 'Room mics first, the main array last of all'],
    correct: 'The main array alone, then spots if needed',
    explain: 'In a quiet studio or recital the main array may give the complete sound. If it does not, raise each spot from silence only until the part you need is clear.',
    why: {
      'A close mic on each instrument first': 'That is a production choice for a dry, separate sound. Make that choice before you start.',
      'Room mics first, the main array last of all': 'Add room mics after the main array, and only when the room’s decay helps the music.',
    },
  },
  {
    id: 'pe.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Turning up a distant mic to hear a masked part also raises what?',
    options: ['The spill that masked it', 'Only the part you want', 'Nothing else in the room'],
    correct: 'The spill that masked it',
    explain: 'A distant mic hears the whole stage: turning it up turns up the spill that caused the masking. Closer, directional pickup or a rehearsed balance helps more.',
    why: {
      'Only the part you want': 'The mic cannot choose; it hears everything at its distance.',
      'Nothing else in the room': 'It raises the whole stage with the part.',
    },
  },
  {
    id: 'pe.two.0',
    page: 'twoMic',
    prompt: 'The conga mic is 1 m closer to the strike than the pair is. What is the time gap?',
    options: ['About 2.9 ms', 'About 29 ms', 'About 0.29 ms'],
    correct: 'About 2.9 ms',
    explain: 'Sound travels at about 343 m/s, so 1 m of path difference is about 2.9 ms (1 ÷ 343 s). This is a rough estimate, not a delay setting.',
    why: {
      'About 29 ms': 'That would be about 10 m of path.',
      'About 0.29 ms': 'That would be about 10 cm of path.',
    },
  },
  {
    id: 'pe.two.1',
    page: 'twoMic',
    prompt: 'The pair and the support sound hollow together. What do you change first?',
    options: ['The support’s position, angle or level', 'Invert the support and leave it that way', 'Delay the support to the nearest capsule'],
    correct: 'The support’s position, angle or level',
    explain: 'Compare the main pickup alone, the support alone and both. Change position, angle or support level first; a delay fits one player at most. Flipping polarity changes the sign, not when the sound arrives.',
    why: {
      'Invert the support and leave it that way': 'Flipping the polarity is a quick test of how two mics add together. It does not fix timing.',
      'Delay the support to the nearest capsule': 'Every instrument has its own path difference; one delay fits one at most.',
    },
  },
  {
    id: 'pe.two.2',
    page: 'twoMic',
    prompt: 'Should every spot be aligned to one strike?',
    options: ['Only as a trial: each has its own delay', 'Align them to the single loudest strike', 'Align them to the pair’s nearest capsule'],
    correct: 'Only as a trial: each has its own delay',
    explain: 'Each player and instrument has its own path difference, and reflections add more. A deliberate delay needs checking across several sources, registers and listening positions; keep the original tracks.',
    why: {
      'Align them to the single loudest strike': 'That suits one strike and misaligns the rest.',
      'Align them to the pair’s nearest capsule': 'Aligning to one capsule ignores the others and the room.',
    },
  },
  {
    id: 'pe.prac.gain',
    page: 'practice',
    prompt: 'How do you set gain for a percussion ensemble?',
    options: ['On the strongest passage they will play', 'On the quietest shaker part, then add', 'On one cymbal tap before they warm up'],
    correct: 'On the strongest passage they will play',
    explain: 'Ask for the individual accents and the full ensemble; check the mic, any adapter or transmitter, the preamp and the converter. A pad on the mixer cannot repair distortion that happened before it.',
    why: {
      'On the quietest shaker part, then add': 'The first loud accent would then overload.',
      'On one cymbal tap before they warm up': 'One tap says nothing about the full ensemble’s peaks.',
    },
  },
  {
    id: 'pe.prac.3',
    page: 'practice',
    prompt: 'How many supports do you add at first, and why add each one?',
    options: ['At most two, each for a problem you can name', 'One for each player in the group, to be safe', 'As many as the inputs allow'],
    correct: 'At most two, each for a problem you can name',
    explain: 'Add no more than two support channels initially; name the musical problem each solves, and compare the main pickup alone with the main pickup plus its supports, at matched level.',
    why: {
      'One for each player in the group, to be safe': 'Supports without a reason add overlap and noise.',
      'As many as the inputs allow': 'Spare inputs are not a musical reason.',
    },
  },
  supportNeed('pe', 'practice', 'a quiet part'),
  abHole('pe', 'practice'),
  {
    id: 'pe.mix.1',
    page: 'practice',
    prompt: 'A more sensitive mic on the marimba: does it reduce spill?',
    options: ['It does not: it only gives more output', 'It does: higher output means less spill', 'It does, once the fader is pulled down'],
    correct: 'It does not: it only gives more output',
    explain: 'Sensitivity is electrical output per unit of sound pressure; it does not by itself decide how much spill remains once the channels are level-matched. Pattern, distance and aim do.',
    why: {
      'It does: higher output means less spill': 'The spill rises with the output too.',
      'It does, once the fader is pulled down': 'Pulling the fader lowers the part and its spill together.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'pe.s.quiet',
    observation: 'Quiet percussion disappears',
    firstChecks: 'Masking or poor coverage? Check the acoustic balance and the mic position before adding gain.',
    options: ['Balance and coverage, before gain', 'Raise its mic until it comes through', 'Compress the whole ensemble hard'],
    correct: 'Balance and coverage, before gain',
    explain: 'A quiet part lost in the group is usually a balance or coverage problem: rehearse it, then aim or move a mic.',
    why: { 'Raise its mic until it comes through': 'That mic hears the loud parts too.', 'Compress the whole ensemble hard': 'Compression changes the dynamics the piece depends on.' },
  },
  {
    id: 'pe.s.notes',
    observation: 'A pitched instrument has uneven notes',
    firstChecks: 'Does the pickup favor one part of the bars? Test the full register and revise the coverage.',
    options: ['Test the full range; revise coverage', 'EQ out the loud notes one at a time', 'Ask the player to play the low notes louder'],
    correct: 'Test the full range; revise coverage',
    explain: 'A close mic favors the bars nearest it: play the whole register and move or add a mic until the range is even.',
    why: { 'EQ out the loud notes one at a time': 'EQ cannot follow every note across the range.', 'Ask the player to play the low notes louder': 'The playing is not the problem. Fix the coverage instead.' },
  },
  {
    id: 'pe.s.harsh',
    observation: 'Metal accents are harsh',
    firstChecks: 'Local attack or the axis dominating? Increase the distance or change the angle, then reassess.',
    options: ['More distance or a new angle', 'Cut the treble on the cymbal mic hard', 'Ask for softer strikes on accents'],
    correct: 'More distance or a new angle',
    explain: 'A close mic over-emphasizes the attack; a little more distance or another angle keeps the part and softens the edge.',
    why: { 'Cut the treble on the cymbal mic hard': 'That dulls the cymbal, not just its harshness.', 'Ask for softer strikes on accents': 'The accents are part of the music; change the mic’s distance or angle instead.' },
  },
  {
    id: 'pe.s.hollow',
    observation: 'The blend becomes hollow with the spots in',
    firstChecks: 'Overlap with different arrival times? Reduce the spots, and compare positions and polarity.',
    options: ['Lower the spots; compare positions', 'Add more spots to fill in the hole', 'Boost the low mids on the main pair'],
    correct: 'Lower the spots; compare positions',
    explain: 'The spots hear the sound earlier than the main pickup, and that causes comb filtering when they are mixed. Lower the spots, then compare positions and polarity by ear.',
    why: { 'Add more spots to fill in the hole': 'More spots add more arrivals and more combing.', 'Boost the low mids on the main pair': 'EQ cannot fill comb notches.' },
  },
  {
    id: 'pe.s.clip',
    observation: 'Strong accents distort',
    firstChecks: 'Overload somewhere in the chain? Locate the clipping stage and correct it there.',
    options: ['Find the clipping stage; fix it there', 'Pull the channel fader down a little', 'Put a limiter on the main bus'],
    correct: 'Find the clipping stage; fix it there',
    explain: 'Check the mic, any adapter or transmitter, the preamp and the converter: a later control cannot repair overload upstream.',
    why: { 'Pull the channel fader down a little': 'The fader comes after the overload.', 'Put a limiter on the main bus': 'A limiter cannot repair clipping that already happened.' },
  },
  {
    id: 'pe.s.fb',
    observation: 'Feedback begins in quiet passages',
    firstChecks: 'Too much reinforcement or too many open channels? Lower the gain, then revise the mic and monitor geometry.',
    options: ['Lower the gain, then move or mute mics', 'Push the quiet parts up even further', 'Turn the wedges toward the area mics'],
    correct: 'Lower the gain, then move or mute mics',
    explain: 'Lower the gain at once. Before you try EQ, correct the mic and monitor positions, and mute any mic you do not need. Never provoke sustained feedback.',
    why: { 'Push the quiet parts up even further': 'More gain is what started the ring.', 'Turn the wedges toward the area mics': 'That points the wedges’ sound straight at the mics.' },
  },
  {
    id: 'pe.s.rumble',
    observation: 'Clicks or rumbles follow movement',
    firstChecks: 'Stand, cable, frame or mechanical noise? Remove the contact, isolate the mount and secure the cable slack.',
    options: ['Remove contact; isolate; secure cables', 'High-pass the mic as far as it goes', 'Ask the players not to move about'],
    correct: 'Remove contact; isolate; secure cables',
    explain: 'Movement noise travels through stands, frames and cables: break the contact, use an isolating mount, and keep the slack cable clear of paths and pedals.',
    why: { 'High-pass the mic as far as it goes': 'That thins the instruments and leaves the clicks.', 'Ask the players not to move about': 'The stations need movement; secure the hardware.' },
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'pe.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A recital recording of a compact trio (congas, marimba, small percussion) in a good room. Phantom power on every input.',
    setups: [
      { id: 'a', label: 'An X/Y pair about 2.5 m in front and 2.2 m up', ok: true, power: 'phantom', feedback: 'You hear the group and the room as one picture, with a dependable mono sum.' },
      { id: 'b', label: 'The pair plus one support over the congas, for a problem you can name', ok: true, power: 'phantom', feedback: 'Fair: one main pickup, one support with a reason.' },
      { id: 'c', label: 'A close mic on each instrument and no main pickup', ok: false, power: 'phantom', feedback: 'No shared perspective; many overlapping arrivals.' },
      { id: 'd', label: 'A pair 30 cm over one end of the marimba', ok: false, power: 'phantom', feedback: 'It favors a few bars and ignores the rest of the group.' },
      { id: 'e', label: 'A tall stand leaning into the players’ path', ok: false, power: 'phantom', feedback: 'Stands stay clear of paths, pedals and changes.' },
    ],
    reasons: [PAIR_REASON, SAFE_REASON, POWER_REASON, BRAND_REASON, SPOTS_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: one main pickup first, support mics for a clear reason, and nothing in the players’ paths.',
  },
  {
    id: 'pe.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage with a band: the percussion ensemble is reinforced; one player moves between stations. Wedges in front.',
    setups: [
      { id: 'a', label: 'Close directional mics on the stations that need them, wedges where the mics reject most', ok: true, power: 'phantom', feedback: 'This gives gain before feedback where it is needed and puts the monitors where the mics hear least.' },
      { id: 'b', label: 'Two area mics around the moving player’s stations, plus the congas', ok: true, power: 'phantom', feedback: 'Fair: the movement covered with few channels, checked for overlap.' },
      { id: 'c', label: 'A distant spaced pair turned up for the PA', ok: false, power: 'phantom', feedback: 'It raises the stage spill and the PA’s sound with the percussion.' },
      { id: 'd', label: 'A fixed mic where the shaker started, nothing else', ok: false, power: 'none', feedback: 'A fixed capsule cannot follow an instrument moved out of its pickup.' },
      { id: 'e', label: 'Push the wedges until they ring, then back off', ok: false, power: 'none', feedback: 'Never raise the wedges to the point where they ring. Set the level the players need, with a margin before feedback.' },
    ],
    reasons: [{ id: 'r.need', label: 'Reinforce only what does not already reach the audience', role: 'required', feedback: 'Say why: loud instruments may not need help, but the missing detail does.' }, SAFE_REASON, POWER_REASON, BRAND_REASON, { id: 'r.all', label: 'Every loud instrument needs its own close mic', role: 'wrong', feedback: 'Loud instruments may already carry; more open mics leave less margin before feedback.' }],
    explain: 'Two setups pass. What counts is the reasoning: reinforce what is missing, cover the movement, aim the mics’ rejection at the wedges, and never cause feedback on purpose.',
  },
];

const predictions: EnsembleLesson['predictions'] = {
  microphone: { prompt: 'Before you look: which pattern rejects most of what is behind the conga mic?', options: ['Cardioid', 'Omni', 'They reject the same'], after: 'Now sweep SOURCE ANGLE around the pattern and watch PICKUP.' },
  placement: { prompt: 'Predict: you raise the pair from 2 m to 2.5 m. What changes?', options: ['Which surfaces and instruments dominate', 'Only the level', 'Nothing a listener would notice'], after: 'Higher, the distances to the front and back instruments change — and so do the surfaces the pair hears. Compare at matched level; higher is not automatically better.' },
  context: { prompt: 'The wedge sits in front of the congas on the floor. Can the conga mic reject it?', options: ['Yes — turn the mic’s back toward it', 'No — only an omni can', 'It is already in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'The pair is mic A and the conga mic is mic B. If you flip mic B’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE to another instrument.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'pe.q.1',
    covers: 'meet',
    prompt: 'Why is a percussion ensemble an “extended source”?',
    options: ['Its instruments spread over the stage', 'It plays only very loud notes, all the time', 'It is heard from one single spot on stage'],
    correct: 'Its instruments spread over the stage',
    explain: 'The group spreads over width and depth: a mic near one part misrepresents the rest.',
    why: { 'It plays only very loud notes, all the time': 'It plays the quietest shakers too.', 'It is heard from one single spot on stage': 'It is heard from many spots at once.' },
  },
  {
    id: 'pe.q.2',
    covers: 'meet',
    prompt: 'Where does the sound of a marimba’s low notes come from?',
    options: ['The bars and the long tubes', 'The metal frame and its wheels', 'The mallets themselves'],
    correct: 'The bars and the long tubes',
    explain: 'The bars vibrate and the tubes under them reinforce each note. The tubes are longest at the low end.',
    why: { 'The metal frame and its wheels': 'The frame holds the bars; it does not make the sound.', 'The mallets themselves': 'The mallets strike; the bars sound.' },
  },
  {
    id: 'pe.q.3',
    covers: 'meet',
    prompt: 'A shaker swings out of a fixed mic’s pickup. What helps?',
    options: ['A station mic for its whole movement', 'A brighter mic on the same spot', 'Asking the player for a smaller movement'],
    correct: 'A station mic for its whole movement',
    explain: 'Cover the whole space the movement uses: a station mic and a repeatable working position.',
    why: { 'A brighter mic on the same spot': 'A brighter mic in the same spot still cannot follow the movement.', 'Asking the player for a smaller movement': 'The movement is part of the performance.' },
  },
  {
    id: 'pe.q.4',
    covers: 'setups',
    prompt: 'For a compact group about 3 m wide, where might a first main pair go?',
    options: ['About 2.5 m out, 2.2 m up', 'Among the players, chest high', 'On the floor at the front'],
    correct: 'About 2.5 m out, 2.2 m up',
    explain: 'Try about 2–3 m in front and 2–2.5 m up — a suggested start, then move the whole array and listen.',
    why: { 'Among the players, chest high': 'It would hear whoever is nearest — and be in their way.', 'On the floor at the front': 'Low and close, it hears the front instruments and the floor.' },
  },
  {
    id: 'pe.q.5',
    covers: 'setups',
    prompt: 'How many supports at first?',
    options: ['At most two, each for a need', 'One for each instrument', 'None, even if a part is lost'],
    correct: 'At most two, each for a need',
    explain: 'Add no more than two at first, each for a musical problem you can name.',
    why: { 'One for each instrument': 'That adds overlap before there is a reason.', 'None, even if a part is lost': 'A lost part is a good reason to add a support.' },
  },
  {
    id: 'pe.q.safe',
    covers: 'setups',
    critical: true,
    prompt: 'A player walks between stations during the piece. Where do stands and cables go?',
    options: ['Clear of the paths, pedals and changes', 'Across the path, taped down flat', 'Wherever the very best sound happens to be'],
    correct: 'Clear of the paths, pedals and changes',
    explain: 'Secure stands and cables without interfering with player paths, pedals or instrument changes; keep overhead hardware out of reach, and ears away from close strikes.',
    why: { 'Across the path, taped down flat': 'A taped cable in the walking path is still a trip hazard and a noise source.', 'Wherever the very best sound happens to be': 'No sound is worth a fall or a knocked-over stand.' },
  },
];

export const E12_LESSON: EnsembleLesson = {
  id: 'E12',
  labId: 'ensembles',
  title: 'Percussion Ensembles',
  subtitle: 'Stations of drums, mallets and small percussion: one main pickup first, as few support mics as possible, and the players’ movement covered',
  noun: { one: 'percussion ensemble', many: 'percussion ensembles' },
  model: E12_MODEL,
  micTypeIds: ['arrCard', 'arrOmni', 'arrFig8', 'hdDynCard', 'hdDynHyper', 'mlSdc', 'mlDynCard'],
  zones: E12_ZONES,
  setupPairs: [
    { label: 'The main pair and the conga mic', A: { zone: 'pc.main', typeId: 'arrCard', pattern: 'cardioid' }, B: { zone: 'pc.conga', typeId: 'hdDynCard', pattern: 'cardioid' }, variants: ['trio'], line: 'This gives the whole group, with clearer drum strokes. Check the sum in mono.' },
  ],
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    {
      id: 'pe.prac.order',
      page: 'practice',
      prompt: 'A percussion setup, in order:',
      steps: [
        { text: 'Find the quietest part, the sustained rolls, the instrument changes and the loudest accent', early: 'Start with the music and the players.' },
        { text: 'Make a stage plot; check every path and stand', early: 'Plot the stations and the movement before you place mics.' },
        { text: 'Set gain and monitoring conservatively; rehearse the balance', early: 'Gain comes after the stage plot, once every path and stand is checked.' },
        { text: 'Establish one main pickup; check it in mono', early: 'The main pickup comes before any support.' },
        { text: 'Add as few supports as you can, each for a problem you can name', early: 'Supports come after the main pickup.' },
      ],
      explain: 'Know the music, plot the stage and the movement, set conservative gain, establish one main pickup — and only then add a support for a clear reason.',
    },
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Groups that play the instruments from the drum and percussion lessons: hand drums, concert drums, timpani, cymbals, small percussion and mallet keyboards. Sometimes one percussionist moves among several of them.', src: 'LESSON-PERC' },
    { title: 'WHAT IT ASKS OF YOU', text: 'Keep the rhythms, the pitched parts and the changes in texture clear, from the softest detail to the loudest accent — for a recording, for reinforcement, or both.', src: 'LESSON-PERC' },
    { title: 'HOW IT IS SET OUT', text: 'Players work at stations and often move between instruments. This lab draws a compact group of three stations, and a larger group in two rows.', src: 'LESSON-PERC' },
    { title: 'ITS SIZE', text: 'The three stations drawn here are about 4 m wide; the two rows about 6 m wide and 3 m deep. These are typical layouts, not particular groups.', src: 'LESSON-PERC' },
  ],
  sound: {
    stages: [
      { title: 'Heads, bars and cymbals', text: 'On drums, the sound leaves from the heads (on a conga, also from the open lower end). On mallet keyboards it leaves from the bars and the tubes under them, and on cymbals from both faces.' },
      { title: 'An extended source', text: 'The instruments spread over the stage, near and far, loud and quiet: a mic hears the nearest ones most.' },
      { title: 'Movement', text: 'Shakers, maracas and a moving player change where the sound comes from during the piece — a fixed mic cannot follow an instrument swung out of its pickup.' },
    ],
    attack: 'Strikes reach a close mic first and hardest; a main array hears them softened by distance and the room. A close mic can over-emphasize the attack.',
    body: 'The rolls, rings and resonances blend in the room. A main pickup hears the group’s balance; a support mic hears one part with its neighbors. These are tendencies: groups and rooms vary.',
    head: { diameterMm: 4000, rods: 0, label: 'a percussion ensemble', strikeSrc: 'LESSON-PERC' },
  },
  setting: {
    items: [
      { id: 'paths', label: 'the players’ paths, pedals and changes', short: 'PATHS', note: 'Keep stands and cables clear of the walking routes, the pedals and the instrument changes. Keep overhead hardware out of reach.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Secure stands and cables without interfering with player paths, pedals or instrument changes (L61)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'moves', label: 'one player at several stations', short: 'MOVEMENT', note: 'Watch the whole choreography. Put area mics around the useful playing zones, and add a dedicated mic only where an instrument is still poorly covered. Avoid covering one loud cymbal equally with every area mic.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Place area microphones around useful playing zones (L55); Avoid covering the same loud cymbal equally with every area microphone (L56)' }, tag: 'COVERAGE', scene: 'all' },
      { id: 'metal', label: 'loud metal near quiet parts', short: 'METAL', note: 'A loud cymbal next to a quiet shaker reaches the shaker’s mic too. Agree with the players to move the cymbal farther away before you raise a mic that hears both.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Moving a loud metal source away from a quiet shaker can be more effective (L15)' }, tag: 'SPILL', scene: 'all' },
      { id: 'res', label: 'resonators and vibrating bars', short: 'BARS', note: 'Never block a resonator opening or touch a vibrating bar; keep the mallets’ path above the bars clear.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Never block resonator openings or touch vibrating bars (L50)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'mon', label: 'the wedges and the PA', short: 'MONITORS', note: 'Use each mic’s real polar diagram to place the monitors, and check them again after any move. Mute any mic you do not need.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Use the actual model’s polar diagrams to position monitors (L60)' }, tag: 'FEEDBACK', scene: 'stage' },
      { id: 'scenes', label: 'mutes and scene changes', short: 'SCENES', note: 'Label channels by station. Make sure that any mute or scene change on the mixer keeps the ringing tails and overlaps that the piece needs.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'Any scene changes must preserve the tails and overlaps intended by the piece (L56)' }, tag: 'ROLES', scene: 'stage' },
      { id: 'room', label: 'the room’s decay', short: 'ROOM', note: 'Use room mics only when the room’s decay helps the music. If you want a dry sound with each part processed separately, set that goal before you choose placements.', prov: { kind: 'sourced', src: 'LESSON-PERC', quote: 'use room microphones only when their decay helps the music (L58)' }, tag: 'LATER', scene: 'studio' },
    ],
    stage: 'LIVE: find which parts already reach the audience; reinforce missing detail or balance, not every loud instrument. A louder stage may need closer directional mics; stereo reinforcement must also work for listeners who sit off to the side. Lower the gain at once if ringing starts.',
    studio: 'A RECORDING: in a quiet room the main array may give the whole sound; bring spot mics up from silence until the part you need is clear, and keep the ensemble in the same place in the stereo picture.',
  },
  diagnostic,
  practice: {
    task: 'Choose a compact group with a hand-drum station, a mallet instrument and small percussion. Make a stage plot and check the movement and stands; set gain and monitoring conservatively; establish one main pickup and check it in mono; add no more than two supports, each for a problem you can name; then adapt the setup for live reinforcement without causing feedback. With the players’ agreement, log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: lab5Worksheet({ seating: E12_SEATS.trio, noun: 'group' }),
  },
  unknowns: [
    { text: 'The stations are drawing defaults: congas, a 4.3-octave marimba and a small-percussion table on a shallow arc about 4 m wide; the larger group in two rows. The instruments’ sizes are their own lessons’ (the congas’ 30 in height, the marimba’s and vibraphone’s frames).', dims: [] },
    { text: 'The station mic over the table (60 cm out, in front and above) and the area mics’ directions are drawing defaults; the area mics’ 1.25 m sits in the usual 1–1.5 m starting range for a section support.', dims: [] },
    { text: 'One player moving between stations is taught in words; the lab does not draw the walking path.', dims: [] },
  ],
  live: { wedges: E12_WEDGES },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. A percussion ensemble has no single right setup: rehearse the balance, establish one main pickup, then add a support only for a problem you can name. Every group, room and production is different: experiment, compare at matched level, and trust your ears. The lab is silent and draws a simplified picture: typical layouts, ideal patterns, straight paths and distances read from the drawing. Keep your ears away from close strikes.',
  copy: { words: ensembleWords('percussion ensemble') },
  ensemble: {
    seatings: { trio: 'perc.trio', large: 'perc.large' },
    setups: E12_SETUPS,
    placeZones: E12_PLACE,
    worked: { trio: 'pcXY', large: 'plXY' },
    meet: {
      figureTitle: 'A PERCUSSION ENSEMBLE',
      figureBadge: 'From above, as the audience faces it · a typical layout, not a particular group',
      sectionsNote: 'A hand-drum station, a marimba and a small-percussion table with a cymbal. Switch SEATING to see two rows with vibraphone, timpani and concert drums. Tap a station.',
      soundNote: 'The arcs show WHERE each instrument’s sound leaves it — never how loud. Drum heads send sound up and out, mallet keyboards from their bars and tubes, and cymbals from both faces. A main array hears all of it, blended by the room.',
      mainAt: TR_C,
    },
    before: [
      { title: 'KNOW THE PIECE', text: 'Find the quietest instrument, the loudest accent, the low notes, the sustained rolls, the instrument changes and the walking routes.' },
      { title: 'REHEARSE THE BALANCE', text: 'Do this acoustically, before any mic goes up. Put quiet parts where the main pickup can hear them, but keep the players’ sightlines and technique. Agree on every change with the performers.' },
      { title: 'PLOT THE STAGE', text: 'Mark the instruments, players, instrument changes, wedges, main PA speakers and safe cable routes. Label each mic by the source or area it serves, with its pattern, power, pad, height, distance, angle and routing.' },
      { title: 'PLAN THE INPUTS', text: 'Plan enough channels for the busiest moment, when the most instruments sound together, not for an average moment of the piece.' },
    ],
    safety: 'Use suitably rated stands, secure them, and keep overhead hardware out of reach. Keep cables clear of paths, pedals and instrument changes. Never block a resonator or touch a vibrating bar. Keep ears away from close strikes and use hearing protection when the exposure warrants it. Avoid uncontrolled feedback.',
    workedWords: {
      begin: 'After our research, this is where we suggest you begin with a compact percussion group: one main pair in front and a little above — a suggested place to start and compare, not a rule.',
      clearance: 'Put the stand in front of the group, clear of the players’ paths and out of the audience’s way. Lay its cable flat and out of the walkways.',
    },
    learnZones: [
      'What you just did, in words. After our research, the blue zones are where we suggest you begin with the main array — about 2–3 m in front and 2–2.5 m up for a compact group. A wide or deep group may need a different approach: compare.',
      'Move the complete array to change the direct-to-room ratio and the front–back balance; raising it changes which surfaces and instruments dominate. Compare at a consistent, moderate level.',
      'Keep the array’s own spacing and angles as you move it. A different spacing makes a different method, so change it only on purpose.',
    ],
  },
};
