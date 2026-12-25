/**
 * E08 ACOUSTIC DUOS AND SMALL GROUPS — the lesson as DATA (the 2026-10-07
 * journey). Words from the owner's lesson (docs/labs/miking/source_text/
 * Acoustic-Duos-and-Small-Groups-Miking-Technique.txt; "L<n>" in comments
 * only); research in docs/labs/miking/acoustic_small_group/; corrections
 * G4-E08-* in CORRECTIONS_LOG.md (the 3:1 example reworded to mic-to-mic;
 * the academy name and the institutional wording not carried; the
 * published equal-distance rule added). A thin lesson: the 3:1 and
 * equal-distance readouts are derived from the drawing (stagePlot.ts).
 * Suggested starting points; no sources on screen; FULLY SILENT.
 */
import type { DiagnosticItem, LessonPages, MikingScenario, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { EnsembleLesson } from '../shared/ensemble/ensembleData.ts';
import { abHole, BRAND_REASON, ensembleWords, hearingCheck, msMono, noThreeToOne, ortfFixed, POWER_REASON } from '../shared/ensemble/ensembleItems.ts';
import { E08_MODEL, E08_PLACE, E08_SETUPS, E08_WEDGES, E08_ZONES, PAIR_C } from './geometry.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet an acoustic duo and a small group — guitar and mandolin; guitar, fiddle and bass — and see where each sound leaves: the guitar’s top, the opening in the mandolin’s top, the fiddle’s top under the player’s chin, and low on the bass, near its bridge.',
    credit: { scenarios: ['ac.meet.1', 'ac.meet.2', 'ac.meet.3'], note: 'Answer the three checks on where the sound comes from.' },
    takeaway: 'With a quiet acoustic group, the sound comes together in the room. Where each player sits — and how far from a main mic — is part of the mix before any mic is chosen.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real setups drawn on the group — an X/Y pair and a 17 cm pair with the players equally far from the mics, a spot for the quieter instrument, two or three spots kept far enough apart, a pickup through a DI.',
    credit: { scenarios: ['ac.set.1', 'ac.set.2', 'ac.hear'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Ensemble-first or individual control — neither is more professional. Seat the players about the same distance from a main pair, change the seating before the EQ, and add a spot only for a clear reason.',
  },
  microphone: {
    title: 'Choose the microphones',
    goal: 'Compare coincident, near-coincident and spaced pairs by what they do for a small group, and choose spots by their pattern.',
    credit: { scenarios: ['ac.mic.1', 'ac.ortf', 'ac.ms', 'ac.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'X/Y and M/S stay stable in mono; a near-coincident pair gives a wider image and still keeps a clear sense of direction; use a spaced pair only in a quiet, good-sounding room.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and move the pair yourself — closer, farther, higher — and watch the players’ distances to it: the equal-distance idea, read from the drawing.',
    credit: { scenarios: ['ac.place.1', 'ac.place.2', 'ac.31', 'ac.rec.2'], interactive: 'twoZones', note: 'Rest the pair’s center, clear of the players, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Move the pair in small steps and judge the blend, the room, the width and the mono sum. When the players sit about equally far from the pair, it hears each of them at about the same level — moving a player is often the simplest balance control.',
  },
  context: {
    title: 'Reinforcement and recording',
    goal: 'Turn the guitar spot so its rejection (where it hears least) faces the guitarist’s wedge — and decide what a small room really needs from a PA.',
    credit: { scenarios: ['ac.ctx.1', 'ac.ctx.2', 'ac.ctx.studio', 'ac.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: turn the guitar spot (or change its pattern) until its rejection faces the wedge. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Live work favors close directional mics, pickups or DIs; use a stereo pair only where it is safe. In a small room, less reinforcement may sound more natural. Stop the group before moving equipment; do not push the system into feedback during a performance.',
  },
  twoMic: {
    title: 'The pair and a spot',
    goal: 'The main pair and the guitar spot: see how much earlier the spot hears the guitar, what polarity changes and what it does not, and judge the sum in mono.',
    credit: { scenarios: ['ac.first', 'ac.two.1', 'ac.two.2'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the three checks.' },
    takeaway: 'The delay comes from the path difference: how much farther a player’s sound travels to one mic than to the other, not how far apart the mics are. Polarity changes the sign, never the time. Do not assume a polarity switch or a delay fixes poor mic placement.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to its likely cause and the first change to try.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'The players first — their seating, angle and dynamics — then the pair, then the spots; EQ last. If the mono sum is thin, look at where the mics and players are before you try processing.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a small-group recording in order, choose and justify a setup for each of two briefs, and say what 3:1 can and cannot do.',
    credit: { scenarios: ['ac.prac.order', 'ac.prac.gain', 'ac.prac.setup1', 'ac.prac.setup2', 'ac.prac.3', 'ac.hole', 'ac.prac.4'], note: 'Put the steps in order, answer the gain check, complete both briefs, and answer the three reasoning cards. The observation sheet is optional.' },
    takeaway: 'Seat the group, capture it with the simplest pair that does the job, move the pair in small steps, reseat the players before you use EQ, add one spot at a time for a reason, and check polarity and mono with everything on.',
  },
};

/* THE CHECKS. Lesson refs (comments only): meet L4–L6, L16, L20 · set L5–L7, L16–L17 · mic L9–L13 · place L10, L16–L17 · ctx L36–L39 · two L31–L32 · prac L27–L35, L107–L112. */
const scenarios: MikingScenario[] = [
  {
    id: 'ac.meet.1',
    page: 'meet',
    prompt: 'How does a mic aimed straight into a guitar’s sound hole tend to sound?',
    options: ['Boomy, heavy in the low end', 'Thin, with little of the body', 'Exactly like the guitar in the room'],
    correct: 'Boomy, heavy in the low end',
    explain: 'Aimed straight at the hole, a mic hears the resonance of the air inside the guitar and sounds boomy; toward the 12th fret or the bridge area it is usually more balanced.',
    why: {
      'Thin, with little of the body': 'The hole is where the low end is strongest, not weakest.',
      'Exactly like the guitar in the room': 'Close in, a mic hears one part of the instrument, not the whole.',
    },
  },
  {
    id: 'ac.meet.2',
    page: 'meet',
    prompt: 'Why can a mandolin or fiddle dominate a guitar’s mic?',
    options: ['Its bright highs carry along its axis', 'It is the loudest instrument in the group, by far', 'It radiates mostly into the floor'],
    correct: 'Its bright highs carry along its axis',
    explain: 'Bright instruments like a mandolin or fiddle send their highs more one way than another; keep that side from pointing at a neighbor’s mic.',
    why: {
      'It is the loudest instrument in the group, by far': 'It need not be loud; its brightness is what cuts through.',
      'It radiates mostly into the floor': 'Not a mandolin or fiddle. Only the upright bass sends much into the floor, through its endpin — and even the bass sounds mostly from its body.',
    },
  },
  {
    id: 'ac.meet.3',
    page: 'meet',
    prompt: 'What does an upright bass add through the floor?',
    options: ['Low-frequency vibration a stand can carry', 'Bright detail from the strings and the bow', 'Nothing the mics can pick up'],
    correct: 'Low-frequency vibration a stand can carry',
    explain: 'An upright bass and other low instruments make the floor vibrate and set off the room’s own resonances; isolate the mic stands and mark the positions.',
    why: {
      'Bright detail from the strings and the bow': 'Detail comes from the top and strings; the floor carries the lows.',
      'Nothing the mics can pick up': 'A stand on the same floor can pass the vibration to a mic.',
    },
  },
  {
    id: 'ac.set.1',
    page: 'setups',
    prompt: 'One instrument dominates the pair. What do you try first?',
    options: ['Move the player or change their angle', 'Add a spot to the quieter one, and bring it up loud', 'EQ the louder one down in the mix'],
    correct: 'Move the player or change their angle',
    explain: 'Physical arrangement is part of the mix: move a loud instrument farther away, bring a quiet one closer, or turn a directional one — before EQ or spots.',
    why: {
      'Add a spot to the quieter one, and bring it up loud': 'A loud spot pulls that player out of the group; balance the players first.',
      'EQ the louder one down in the mix': 'In a pair, both players share the same channels — EQ changes both.',
    },
  },
  {
    id: 'ac.set.2',
    page: 'setups',
    prompt: 'Which approach is the more professional one for a small group?',
    options: ['Neither: it depends on the room and the goal', 'Close mics on each player, for the most control', 'One pair, because fewer mics sound purer'],
    correct: 'Neither: it depends on the room and the goal',
    explain: 'Neither approach is automatically more professional. Ensemble-first keeps the interaction and the room; individual control lets you adjust each source later.',
    why: {
      'Close mics on each player, for the most control': 'More mics also bring more bleed, more phase problems and more stands.',
      'One pair, because fewer mics sound purer': 'A pair can be right when it suits the room and the goal, but not as a rule.',
    },
  },
  hearingCheck('ac', 'setups', 'a loud strummed chorus'),
  {
    id: 'ac.mic.1',
    page: 'microphone',
    prompt: 'Which pair keeps the most stable image and mono sum?',
    options: ['A coincident X/Y pair', 'A spaced pair of omnis', 'Two spots, one on each player'],
    correct: 'A coincident X/Y pair',
    explain: 'With the capsules at the same point, the pair hears each player at the same time: stable localization and a dependable mono sum.',
    why: {
      'A spaced pair of omnis': 'Spacing adds timing differences that can blur the image and change the tone in mono.',
      'Two spots, one on each player': 'Two spots are separate mics, not a stereo pair.',
    },
  },
  ortfFixed('ac', 'microphone'),
  msMono('ac', 'microphone'),
  {
    id: 'ac.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Where does a fiddle’s sound leave?',
    options: ['Up and out from the top, under the chin', 'Straight down from the back plate into the floor', 'From the scroll at the end of the neck'],
    correct: 'Up and out from the top, under the chin',
    explain: 'The top plate and f-holes radiate up and out, the brightest highs roughly square to the top — so a spot sits in front and a little above.',
    why: {
      'Straight down from the back plate into the floor': 'The back radiates too, but much less toward a front mic.',
      'From the scroll at the end of the neck': 'The scroll radiates very little.',
    },
  },
  {
    id: 'ac.place.1',
    page: 'placement',
    prompt: 'The outer player is weak in the pair. What do you change first?',
    options: ['Fit the group inside the pair’s angle', 'Turn the outer player up in the mix to compensate', 'Add a spot on the outer player'],
    correct: 'Fit the group inside the pair’s angle',
    explain: 'If an outer player sits outside the pair’s pickup angle, widen or move the array, or seat the players closer together, before adding mics.',
    why: {
      'Turn the outer player up in the mix to compensate': 'In a pair the outer player has no fader of their own.',
      'Add a spot on the outer player': 'A spot can help later; placement and seating come first.',
    },
  },
  {
    id: 'ac.place.2',
    page: 'placement',
    prompt: 'Why seat the players about the same distance from the main mic?',
    options: ['So each is heard at about the same level', 'So the mic needs less phantom power to run', 'So the 3:1 rule is met for the pair'],
    correct: 'So each is heard at about the same level',
    explain: 'For a small string or horn group, arranging the players at an equal distance from the mic lets it hear each one at about the same level — the balance then comes from their playing.',
    why: {
      'So the mic needs less phantom power to run': 'Phantom power does not depend on the players’ distances.',
      'So the 3:1 rule is met for the pair': '3:1 is for separate mics, never the spacing of one pair.',
    },
  },
  noThreeToOne('ac', 'placement'),
  {
    id: 'ac.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Where should a guitar spot start?',
    options: ['Toward the 12th fret or the bridge area', 'Straight into the sound hole, as close as possible', 'Behind the guitar, at its back'],
    correct: 'Toward the 12th fret or the bridge area',
    explain: 'Aim a guitar spot near the 12th fret or the bridge area rather than straight into the sound hole.',
    why: {
      'Straight into the sound hole, as close as possible': 'That tends to sound boomy.',
      'Behind the guitar, at its back': 'The back radiates far less than the top.',
    },
  },
  {
    id: 'ac.ctx.1',
    page: 'context',
    prompt: 'A duo plays a small room through a mono PA. Which approach fits best?',
    options: ['Close mics, or a narrow mono-safe pair', 'A wide spaced pair, for a bigger sound', 'Two mics spaced as wide as the stage'],
    correct: 'Close mics, or a narrow mono-safe pair',
    explain: 'With a mono PA, do not build a wide stereo array just because two mics are available. Use close mics, or a narrow pair that sums well in mono, whichever is safer and clearer.',
    why: {
      'A wide spaced pair, for a bigger sound': 'Summed to mono, a wide pair can thin out — and feed back sooner.',
      'Two mics spaced as wide as the stage': 'Wider spacing makes the mono sum worse.',
    },
  },
  {
    id: 'ac.ctx.2',
    page: 'context',
    prompt: 'The guitar has a pickup. What does it give a live set?',
    options: ['A stable source that resists feedback', 'The exact sound of the guitar in the room', 'Nothing a microphone does not already give'],
    correct: 'A stable source that resists feedback',
    explain: 'For an acoustic-electric instrument, a pickup or DI often gives the stable foundation, with a microphone blended for natural detail when the stage allows.',
    why: {
      'The exact sound of the guitar in the room': 'The direct sound may not match the guitar you hear in the room.',
      'Nothing a microphone does not already give': 'A pickup hears much less stage spill and feeds back far less.',
    },
  },
  {
    id: 'ac.ctx.studio',
    page: 'context',
    prompt: 'STUDIO · A duo in a good-sounding room. Where do you start?',
    options: ['The simplest pair that works, then listen', 'A close mic on each player first', 'Two room mics, the pair added later'],
    correct: 'The simplest pair that works, then listen',
    explain: 'Seat the musicians in their performance arrangement and capture a rehearsal with the simplest stereo pair that does the job; then move it in small steps.',
    why: {
      'A close mic on each player first': 'If you start with close mics, you lose the sound of the two players together.',
      'Two room mics, the pair added later': 'Get a clear direct sound of the players first; room mics come after that.',
    },
  },
  {
    id: 'ac.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where does a fiddle’s bright sound carry?',
    options: ['Along its own axis, into nearby mics', 'Only to the player’s own ear, nearby', 'Down into the floor under the player'],
    correct: 'Along its own axis, into nearby mics',
    explain: 'A fiddle’s bright sound carries along its own axis, so keep it from pointing straight at a neighbor’s mic.',
    why: {
      'Only to the player’s own ear, nearby': 'It reaches every mic in its path.',
      'Down into the floor under the player': 'The fiddle radiates up and out; the bass reaches the floor.',
    },
  },
  {
    id: 'ac.first',
    page: 'twoMic',
    prompt: 'The guitar spot is 1.3 m closer to the guitar than the pair. What happens?',
    options: ['It hears the guitar about 4 ms earlier', 'Both mics hear it at the same time', 'The pair hears the guitar earlier'],
    correct: 'It hears the guitar about 4 ms earlier',
    explain: 'Sound travels about 1 m in 2.9 ms: 1.3 m is close to 4 ms. Summed, the early spot changes the tone and the image — compare the pair alone, the spot alone and both.',
    why: {
      'Both mics hear it at the same time': 'The mics are at different distances, so the sound reaches each one at a different time.',
      'The pair hears the guitar earlier': 'The spot is closer, so it hears the guitar first.',
    },
  },
  {
    id: 'ac.two.1',
    page: 'twoMic',
    prompt: 'The guitar DI and its mic sound hollow together. What do you check first?',
    options: ['Each path alone, then the polarity', 'More low end on both of the channels to fill it', 'Pan them wide to hide it'],
    correct: 'Each path alone, then the polarity',
    explain: 'Listen to each path alone, compare the polarity, move the mic, and use the smallest correction that works.',
    why: {
      'More low end on both of the channels to fill it': 'A boost cannot fill a cancellation.',
      'Pan them wide to hide it': 'In mono the cancellation returns.',
    },
  },
  {
    id: 'ac.two.2',
    page: 'twoMic',
    prompt: 'A polarity switch makes the guitar fuller. What has it shown?',
    options: ['That this pair of mics sums better', 'That the delay between them is gone', 'That each note now sums well in mono'],
    correct: 'That this pair of mics sums better',
    explain: 'A flip changes where this pair’s peaks and dips fall, so fuller means this one pair of mics now sums better. It does not move the sound in time, and it may hurt other mics or notes: check with all mics on, in mono.',
    why: {
      'That the delay between them is gone': 'A polarity flip never moves an arrival in time.',
      'That each note now sums well in mono': 'A comb filter’s notches fall on some frequencies and not others; one flip helps some notes, not all of them.',
    },
  },
  {
    id: 'ac.prac.gain',
    page: 'practice',
    prompt: 'How do you set the gain for a small group?',
    options: ['On the loudest complete passage', 'On the quietest instrument’s solo', 'On a single strummed chord'],
    correct: 'On the loudest complete passage',
    explain: 'Set gain from the loudest complete passage and leave plenty of headroom; listen for chair noise, page turns and the room too.',
    why: {
      'On the quietest instrument’s solo': 'The first loud chorus would overload the input.',
      'On a single strummed chord': 'One chord says nothing about the full group’s peaks.',
    },
  },
  {
    id: 'ac.prac.3',
    page: 'practice',
    prompt: 'Two spots are 50 cm apart, each 30 cm from its player. What does 3:1 suggest?',
    options: ['Move them to at least 90 cm apart', 'Nothing: the 3:1 idea is only meant for vocals', 'Move each mic farther from its player'],
    correct: 'Move them to at least 90 cm apart',
    explain: 'Keep the mics at least 3 times as far apart as each one is from its source: 3 × 30 cm = 90 cm. This reduces how much each mic hears of the other player, but it does not guarantee phase alignment.',
    why: {
      'Nothing: the 3:1 idea is only meant for vocals': '3:1 applies to any separate mics on adjacent sources.',
      'Move each mic farther from its player': 'Moving each mic farther from its player raises the spacing that 3:1 asks for between the mics.',
    },
  },
  abHole('ac', 'practice'),
  {
    id: 'ac.prac.4',
    page: 'practice',
    prompt: 'The space makes 3:1 impossible. What are your options?',
    options: ['Fewer mics, one stereo pair, or accept bleed', 'Turn the leaking mics up so they cover the leakage', 'Add a mic between the two players'],
    correct: 'Fewer mics, one stereo pair, or accept bleed',
    explain: 'When space makes the rule impossible, reduce the number of mics, move the sources, use one stereo pair, or accept the bleed as part of the ensemble.',
    why: {
      'Turn the leaking mics up so they cover the leakage': 'More level raises the leakage too.',
      'Add a mic between the two players': 'Another mic hears both players too, so it adds more leakage.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'ac.s.disconnected',
    observation: 'The group sounds disconnected',
    firstChecks: 'Too many close spots, or spots too loud? Lower the spots, restore the main pair, rebalance the players physically.',
    options: ['Lower the spots; restore the pair', 'Add reverb to glue it together', 'Add one more spot per player'],
    correct: 'Lower the spots; restore the pair',
    explain: 'Spots that are too loud pull the players apart; the main pair is what makes them sound like one group.',
    why: { 'Add reverb to glue it together': 'Reverb masks it; the spots are the cause.', 'Add one more spot per player': 'More spots pull the group apart even more.' },
  },
  {
    id: 'ac.s.thin',
    observation: 'The mono mix becomes thin',
    firstChecks: 'Timing and off-axis differences between mics? Change the spacing or angle, reduce mics, check the array in mono.',
    options: ['Change spacing or angle; fewer mics', 'Boost the low end on the master', 'Pan everything to the center'],
    correct: 'Change spacing or angle; fewer mics',
    explain: 'Some frequencies cancel when the mics are summed: change the mic positions, then check in mono.',
    why: { 'Boost the low end on the master': 'A boost cannot fill a cancellation.', 'Pan everything to the center': 'Panning does not change what cancels.' },
  },
  {
    id: 'ac.s.dominates',
    observation: 'One instrument dominates',
    firstChecks: 'Too close, too loud, or aimed at the array? Move the player, change the angle or the arrangement before EQ.',
    options: ['Move the player or change the angle', 'Cut that instrument with EQ', 'Raise the others with loud spots'],
    correct: 'Move the player or change the angle',
    explain: 'The balance starts with where each player sits: the distance and angle to the pair.',
    why: { 'Cut that instrument with EQ': 'The pair hears everyone, so EQ on the pair changes every player’s sound in that range.', 'Raise the others with loud spots': 'Adding spots first only hides a seating problem.' },
  },
  {
    id: 'ac.s.outer',
    observation: 'An outer player is weak',
    firstChecks: 'Is that player outside the pair’s pickup angle? Widen or move the array, or seat the players closer together.',
    options: ['Widen or move the pair; reseat', 'Turn the pair toward the weak player', 'Add one more mic out on that side'],
    correct: 'Widen or move the pair; reseat',
    explain: 'Seat the players inside the pair’s angle, or move the pair so the whole group fits inside it.',
    why: { 'Turn the pair toward the weak player': 'That pulls the whole image sideways.', 'Add one more mic out on that side': 'One more mic, out to the side, adds timing problems in a small group.' },
  },
  {
    id: 'ac.s.boomy',
    observation: 'The acoustic guitar sounds boomy',
    firstChecks: 'Aimed at the sound hole, or a room mode? Move toward the 12th fret or the bridge area and reassess the distance.',
    options: ['Move toward the 12th fret or bridge', 'Cut the lows hard on the guitar', 'Move the mic closer to the hole'],
    correct: 'Move toward the 12th fret or bridge',
    explain: 'Fix the placement first: aim away from the hole, toward the 12th fret or the bridge, then adjust the distance.',
    why: { 'Cut the lows hard on the guitar': 'EQ treats the symptom; the aim causes it.', 'Move the mic closer to the hole': 'Closer to the hole is boomier still.' },
  },
  {
    id: 'ac.s.harsh',
    observation: 'The bright instrument sounds harsh',
    firstChecks: 'On-axis pickup or too much proximity? Move off-axis, change the height or distance.',
    options: ['Move off its axis; change the height', 'Add a de-esser and a high cut to that channel', 'Bring the mic in closer'],
    correct: 'Move off its axis; change the height',
    explain: 'Move the mic off the bright axis, a little higher or farther away, and the harsh edge softens before any processing.',
    why: { 'Add a de-esser and a high cut to that channel': 'Starting with processing only hides a placement problem.', 'Bring the mic in closer': 'Closer is brighter and harsher.' },
  },
  {
    id: 'ac.s.rumble',
    observation: 'Mechanical rumble or chair noise',
    firstChecks: 'The stand, the floor or the player moving? Isolate the stands, secure the cables, change the chair, a gentle low cut if needed.',
    options: ['Isolate stands; secure the cables', 'Turn the whole mix down', 'Ask the players to stop moving while they play'],
    correct: 'Isolate stands; secure the cables',
    explain: 'First isolate the stands from the floor and secure the cables so they cannot move. Use a gentle low cut only if you still need one.',
    why: { 'Turn the whole mix down': 'The rumble stays in the same proportion.', 'Ask the players to stop moving while they play': 'Movement is part of playing; fix the mounting instead.' },
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'ac.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A guitar-and-fiddle duo records in a quiet, good-sounding room; they want a natural, together sound. Phantom power available.',
    setups: [
      { id: 'a', label: 'An X/Y pair about equally far from both players, then listen', ok: true, power: 'phantom', feedback: 'Ensemble-first: the simplest pair that does the job, with the players setting the balance.' },
      { id: 'b', label: 'A 17 cm pair, plus one guitar spot faded up a little from silence', ok: true, power: 'phantom', feedback: 'Fair: a pair first, one spot for a clear reason.' },
      { id: 'c', label: 'Two spots 40 cm apart, each 30 cm from its player, no pair', ok: false, power: 'phantom', feedback: 'The spots are closer together than 3:1 asks, and no pair joins the players: expect comb filtering and a disconnected sound.' },
      { id: 'd', label: 'A mic straight into the guitar’s sound hole', ok: false, power: 'phantom', feedback: 'Boomy, and it does not hear the duo as one sound.' },
      { id: 'e', label: 'A spaced pair 2 m apart right in front of them', ok: false, power: 'phantom', feedback: 'Too wide and too close: a hole in the middle.' },
    ],
    reasons: [
      { id: 'r.pair', label: 'One pair first, equally far from each player', role: 'required', feedback: 'Say why: the balance comes from the players.' },
      { id: 'r.safe', label: 'Stands clear of the bow, the hands and the walkways', role: 'required', feedback: 'Safe placement is part of every passing setup.' },
      POWER_REASON,
      BRAND_REASON,
    ],
    explain: 'More than one setup passes. What counts is the reasoning: one pair first, about equally far from each player; a spot only for a reason; and nothing in the bow’s way.',
  },
  {
    id: 'ac.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · The same duo plays a small bar through a mono PA with one wedge; the guitar has a pickup. Phantom power available.',
    setups: [
      { id: 'a', label: 'The guitar by DI, a close spot on the fiddle, the wedge in the spot’s null', ok: true, power: 'phantom', feedback: 'Stable reinforcement: the DI for the guitar, a close spot for the fiddle.' },
      { id: 'b', label: 'Two close spots at least 3:1 apart, the guitar DI blended under its mic', ok: true, power: 'phantom', feedback: 'Fair, with the DI and the mic checked for polarity and in mono.' },
      { id: 'c', label: 'A wide spaced pair into the mono PA', ok: false, power: 'phantom', feedback: 'Thin in mono and short of gain before feedback.' },
      { id: 'd', label: 'Push the wedge until it rings, then back off', ok: false, power: 'phantom', feedback: 'Do not push the wedge into feedback in a show; start low. Ringing out is a careful check done before the show.' },
      { id: 'e', label: 'A stand where the bow and the walkway cross', ok: false, power: 'phantom', feedback: 'Keep stands out of reach of a performer or a bow.' },
    ],
    reasons: [
      { id: 'r.close', label: 'Close mics or the pickup for gain before feedback', role: 'required', feedback: 'Say why: a live show needs stable gain.' },
      { id: 'r.null', label: 'The wedge where each mic rejects most', role: 'required', feedback: 'Check each mic’s real polar plot.' },
      POWER_REASON,
      BRAND_REASON,
    ],
    explain: 'Two setups pass. What counts is the reasoning: close pickup or a DI for gain, the wedge in each mic’s null, no feedback caused on purpose, and nothing in the players’ way.',
  },
];

const predictions: EnsembleLesson['predictions'] = {
  microphone: { prompt: 'Before you look: which pattern rejects most of the room behind it?', options: ['Cardioid', 'Omni', 'They reject the same'], after: 'Now sweep SOURCE ANGLE around the pattern and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the pair from the arc’s center toward the guitarist. What changes most?', options: ['The guitar gets louder than the rest', 'Only the overall level', 'Every player gets louder equally'], after: 'Off the center, the players are no longer equally far from the pair: SPREAD grows, and the nearest one leads. Compare at matched level.' },
  context: { prompt: 'The wedge sits in front of the guitarist, below the guitar spot. Can the spot reject it?', options: ['Yes — aim the mic’s back toward it', 'No — only an omni can', 'It already sits in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'A main pair and a guitar spot. If you flip mic B’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE to another player.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'ac.q.1',
    covers: 'meet',
    prompt: 'A spot aimed into a guitar’s sound hole tends to sound…',
    options: ['Boomy', 'Thin', 'Distant'],
    correct: 'Boomy',
    explain: 'Aimed straight at the hole, a mic hears the boomy resonance of the air inside the guitar; aimed toward the 12th fret or bridge, it sounds more balanced.',
    why: { Thin: 'The hole is where the low end is strongest.', Distant: 'A mic near the hole sounds close and heavy, not distant.' },
  },
  {
    id: 'ac.q.2',
    covers: 'meet',
    prompt: 'Which instrument most easily sends bright sound into a neighbor’s mic?',
    options: ['A mandolin or fiddle', 'An upright bass', 'A nylon-string guitar'],
    correct: 'A mandolin or fiddle',
    explain: 'Bright instruments send their highs mostly in one direction; point them away from a neighbor’s mic.',
    why: { 'An upright bass': 'The bass sends its lows all around it and into the floor.', 'A nylon-string guitar': 'It is warmer and quieter than a mandolin or fiddle.' },
  },
  {
    id: 'ac.q.3',
    covers: 'setups',
    prompt: 'Two spots are each 30 cm from their players. How far apart might they start?',
    options: ['At least 90 cm', 'About 30 cm', 'It does not matter for spots'],
    correct: 'At least 90 cm',
    explain: 'The 3:1 starting point: mic-to-mic at least 3 times each mic’s distance to its own source.',
    why: { 'About 30 cm': 'That is the distance to the source; 3:1 asks for three times that between the mics.', 'It does not matter for spots': 'Spots that are too close together hear each other’s player, and the mix gets comb filtering.' },
  },
  {
    id: 'ac.q.4',
    covers: 'setups',
    prompt: 'One player dominates the pair. First move?',
    options: ['Reseat or turn that player', 'EQ them down in the mix', 'Spot the others loudly'],
    correct: 'Reseat or turn that player',
    explain: 'Physical arrangement is part of the mix; change the seating before EQ or spots.',
    why: { 'EQ them down in the mix': 'Every player is in the pair’s two channels, so EQ changes them all.', 'Spot the others loudly': 'Loud spots pull the group apart.' },
  },
  {
    id: 'ac.q.5',
    covers: 'setups',
    prompt: 'A group plays through a mono PA in a small room. Which kind of pair suits it?',
    options: ['A close or narrow pair', 'A wide spaced pair, for size', 'A wide pair of omnis'],
    correct: 'A close or narrow pair',
    explain: 'Do not build a wide stereo array just because two mics are available; a mono or narrow, mono-compatible approach is safer and clearer.',
    why: { 'A wide spaced pair, for size': 'Summed to mono it can thin out and feed back sooner.', 'A wide pair of omnis': 'Omnis hear even more of the PA.' },
  },
  {
    id: 'ac.q.6',
    covers: 'setups',
    critical: true,
    prompt: 'You need to move a mic stand during the set. What do you do?',
    options: ['Wait for a break or a stop, then move it', 'Reach in quickly during a quiet verse', 'Slide it while they keep playing'],
    correct: 'Wait for a break or a stop, then move it',
    explain: 'Keep stands out of reach of a performer, a bow, a case or a stagehand — and wait for a break or stop the group before moving equipment.',
    why: { 'Reach in quickly during a quiet verse': 'A quick reach mid-song, near bows and hands, is how accidents happen.', 'Slide it while they keep playing': 'A moving stand near a bow or a hand is a hazard.' },
  },
];

export const E08_LESSON: EnsembleLesson = {
  id: 'E08',
  labId: 'ensembles',
  title: 'Acoustic Duos and Small Groups',
  subtitle: 'Players about equally far from one pair; a spot only for a reason, 3:1 between spots',
  noun: { one: 'small acoustic group', many: 'small acoustic groups' },
  model: E08_MODEL,
  micTypeIds: ['arrCard', 'arrOmni', 'sdcCard'],
  zones: E08_ZONES,
  setupPairs: [{ label: 'The main pair and a guitar spot', A: { zone: 'ac.main', typeId: 'arrCard', pattern: 'cardioid' }, B: { zone: 'ac.ag', typeId: 'sdcCard', pattern: 'cardioid' }, line: 'Blended under the pair, the spot makes the quieter instrument clearer; check the sum in mono.' }],
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    {
      id: 'ac.prac.order',
      page: 'practice',
      prompt: 'A small-group recording, in order:',
      steps: [
        { text: 'Hear the group unamplified; seat them in their arrangement', early: 'Start by listening, with the players where they play.' },
        { text: 'Record a pass with the simplest pair that does the job', early: 'The pair comes once the group is seated.' },
        { text: 'Move the pair in small steps; reseat before the EQ', early: 'Adjust the pair before adding mics.' },
        { text: 'Add one spot at a time, for a clear reason', early: 'Spots come after the pair is right.' },
        { text: 'Check polarity and mono with every mic on', early: 'These checks come last, once every mic is on.' },
      ],
      explain: 'Seat the group, record a pass with the simplest pair that does the job, move the pair in small steps and reseat before the EQ, add one spot at a time — then check polarity and mono with every mic on.',
    },
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Acoustic duos and small groups — guitar and mandolin, voice and strings, folk trios, jazz duos, small string groups — quiet ensembles whose sound is made in the room.', src: 'LESSON-ACOUSTIC' },
    { title: 'WHAT IT ASKS OF YOU', text: 'One clear picture of the whole group, with enough control to fix real balance problems: a main stereo pair first, then spots and DIs for support — in a studio or on a small stage.', src: 'LESSON-ACOUSTIC' },
    { title: 'HOW IT IS SEATED', text: 'This lab seats the players on an arc around a point in front of them — where a main pair hears each of them at about the same distance.', src: 'LESSON-ACOUSTIC' },
    { title: 'ITS SIZE', text: 'About 2–3 m across, the players 1.5 m from the arc’s center. A typical seating, not a particular group.', src: 'LESSON-ACOUSTIC' },
  ],
  sound: {
    stages: [
      { title: 'Each instrument its own way', text: 'The guitar’s sound leaves from its top and hole, the mandolin’s bright sound from its opening, the fiddle’s up from under the chin, and the bass’s low notes from its bridge and into the floor.' },
      { title: 'The room joins them', text: 'In a quiet group the room’s reflections blend the players into one sound — what a main pair hears.' },
      { title: 'A close mic hears a part', text: 'Close in, a spot hears one region of one instrument — and its brighter neighbors, if they point at it.' },
    ],
    attack: 'Picks and bows reach a close spot first and clearest; a main pair hears them softened by distance and the room.',
    body: 'The sustained group sound blended in the room. A pair hears the blend; a spot, more of one player. These are tendencies: groups and rooms vary.',
    head: { diameterMm: 2500, rods: 0, label: 'a small acoustic group', strikeSrc: 'LESSON-ACOUSTIC' },
  },
  setting: {
    items: [
      { id: 'seating', label: 'the seating and each player’s angle', short: 'SEATING', note: 'Move a loud instrument farther away, bring a quiet one closer, or turn a directional one — before EQ or compression. Mark chairs, stands and mic bases so a second take returns to the same geometry.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Physical arrangement is part of the mix (L6); Mark chairs, stands, and microphone bases (L16)' }, tag: 'BALANCE', scene: 'all' },
      { id: 'bright', label: 'the bright instruments', short: 'BRIGHT', note: 'Keep a mandolin, fiddle or cymbal from dominating a guitar or vocal mic: move it out of the mic’s direct line, or a little farther away.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Keep high-frequency sources such as mandolin, violin, or cymbals from dominating a guitar or vocal microphone (L16)' }, tag: 'SPILL', scene: 'all' },
      { id: 'floor', label: 'the floor and the bass', short: 'FLOOR', note: 'An upright bass excites room modes and floor vibration: isolate the stands from the floor.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Low instruments and upright bass often need more attention to room modes and floor vibration (L16)' }, tag: 'NOISE', scene: 'all' },
      { id: 'stands', label: 'bows, hands, cases and walkways', short: 'KEEP CLEAR', note: 'Keep stands out of reach of a performer, a bow, a case or a stagehand — and wait for a break or stop the group before moving equipment.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Never place a microphone stand where a performer, bow, instrument case, or stagehand can strike it (L38)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'pa', label: 'the PA and the wedges', short: 'PA', note: 'Close directional mics, pickups or DIs for gain; a stereo pair only where the PA is stereo, the group small and the pair close enough. Put the monitors in each mic’s real null.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Use a stereo pair only when the PA is stereo, the group is small enough for useful coverage (L37)' }, tag: 'FEEDBACK', scene: 'stage' },
      { id: 'pickup', label: 'pickups and DI boxes', short: 'DI', note: 'A pickup or DI often gives the stable live foundation, with a mic blended in for detail. Make sure each path works alone before you blend them.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'a pickup or DI often provides the stable foundation (L39)' }, tag: 'ROLES', scene: 'stage' },
      { id: 'noise', label: 'chairs, pages and the room', short: 'NOISE', note: 'Listen for chair noise, page turns, foot movement, ventilation and the room’s reflections when you set the gain.', prov: { kind: 'sourced', src: 'LESSON-ACOUSTIC', quote: 'Monitor chair noise, page turns, foot movement, HVAC, and room reflections (L34)' }, tag: 'LISTEN', scene: 'studio' },
    ],
    stage: 'LIVE: favor stable gain before feedback — close directional mics, pickups or DIs; a stereo pair only where it is safe. Turn the monitors and the stage level down before you use any feedback suppression; in a small room, less reinforcement may sound more natural.',
    studio: 'A RECORDING: seat the group as they play, record them with the simplest pair that does the job, move the pair in small steps, change the players before the EQ, then add one spot at a time for a clear reason.',
  },
  diagnostic,
  practice: {
    task: 'With the players’ agreement, seat the group, capture it with one pair about equally far from each player, move the pair in small steps, reseat before the EQ, add one spot at a time with a reason (3:1 between spots), and check polarity and mono. Log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'group', label: 'The group and its seating', kind: 'text' },
      { id: 'goal', label: 'What it is for', kind: 'choice', choices: ['recording', 'small PA', 'both'] },
      { id: 'pair', label: 'The pair: method, distance, the players’ distances', kind: 'text' },
      { id: 'spots', label: 'Spots or DIs, and the reason for each', kind: 'text' },
      { id: 'change', label: 'Which seating change helped most', kind: 'text' },
      { id: 'notes', label: 'What you heard: blend, width, room, mono (in words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The seating is a drawing default: the players on an arc 1.5 m from a point 0.7 m in front of the group’s front line, the guitarist in the same place in the duo and the trio, a wedge 1 m in front of the guitarist.', dims: [] },
    { text: 'The pair sits at the arc’s center 1.3 m up (a drawing default; a pair for a small string group often sits about 30 cm–2 m from the players), on a boom stand from the audience side.', dims: [] },
    { text: 'The spots borrow their distances from the instrument lessons (guitar 22.5 cm, mandolin 35 cm, fiddle 30 cm, bass 22 cm).', dims: [] },
  ],
  live: { wedges: E08_WEDGES },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. A small group has no single right setup: seat the players, start with one pair about equally far from each of them, and add a spot only for a clear reason, 3:1 between spots. The readouts are calculated from the drawing — straight paths, ideal patterns, no room — to compare setups, not to measure a room. Every group, room and production is different: experiment, compare at matched level, and trust your ears. Keep stands clear of bows, hands and walkways; protect your hearing; do not push the system into feedback during a performance.',
  copy: { words: ensembleWords('group') },
  ensemble: {
    seatings: { duo: 'acoustic.duo', trio: 'acoustic.trio' },
    setups: E08_SETUPS,
    placeZones: E08_PLACE,
    worked: { duo: 'xy', trio: 'xy' },
    meet: {
      figureTitle: 'A SMALL ACOUSTIC GROUP',
      figureBadge: 'From above, as the audience sees it · a typical seating, not a particular group',
      sectionsNote: 'A seated guitar and mandolin on an arc around a point in front of them. Switch SEATING for the guitar, fiddle and bass trio. Tap a player.',
      soundNote: 'The arcs show WHERE each sound leaves — never how loud. The guitar’s sound leaves from its top, the mandolin’s bright sound from its opening. A main pair at the arc’s center hears both instruments from about the same distance.',
      mainAt: PAIR_C,
    },
    before: [
      { title: 'LISTEN UNAMPLIFIED', text: 'From the listener’s position: the loudest and softest sections, unison and harmony, sustained notes, rhythmic passages and any solos.' },
      { title: 'CHOOSE THE GOAL', text: 'Ensemble-first — the group as one acoustic instrument — or individual control with spots and direct outputs. Neither is automatically more professional.' },
      { title: 'SEAT THEM', text: 'Seat every player about the same distance from where the main pair will go. Then move a loud instrument farther, a quiet one nearer, and turn bright instruments away from their neighbors’ mics.' },
      { title: 'MARK IT', text: 'Mark the chairs, stands and mic bases so a second take or the second set returns to the same layout.' },
    ],
    safety: 'Keep stands out of reach of a performer, a bow, a case or a stagehand; wait for a break or stop the group before moving equipment. Keep cables secured and walkways clear. Protect your hearing; do not push the system into feedback during a performance.',
    workedWords: {
      begin: 'After our research, this is where we suggest you begin with a small group: one pair where the players are about equally far from it — a place to start and compare, not a rule.',
      clearance: 'The boom stand reaches in from the audience side, its base clear of the players’ feet, the bows and the walkway; its cable dressed flat.',
      height: 'About 1.3 m up — a little above the instruments, so it hears each one over the others’ hands and bows.',
      forward: 'At the point the players sit around, about 1.5 m from each, so every player is about equally far from the pair. Move it closer and the nearest player leads; farther, more blend and more room.',
    },
    learnZones: [
      'What you just did, in words. After our research, the blue zones are where we suggest you begin with the pair — about 1–2 m from the players, a little above the instruments, at a point about equally far from each player. These are places to start and compare, not the one best place.',
      'Watch SPREAD: the difference between the nearest and the farthest player’s distance to the pair. Near zero, the players’ sounds reach the pair about equally; moving a player is often simpler than moving the mics.',
      'Change one thing at a time and compare at matched level; keep the pair’s own spacing and angle as you move it.',
    ],
    plot: true,
    ring: true,
  },
};
