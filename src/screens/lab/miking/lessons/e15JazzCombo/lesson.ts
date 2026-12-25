/**
 * E15 JAZZ COMBO — the lesson as DATA (the 2026-10-07 journey). Words from
 * the owner's lesson (docs/labs/miking/source_text/Jazz-Combo-Miking-
 * Technique.txt; "L<n>" in comments only); research in docs/labs/miking/
 * jazz_combo/; corrections G4-E15-* in CORRECTIONS_LOG.md (the academy name,
 * the case-study names and the institutional wording are not carried; the amp move is
 * the research's confirmed one). A stage-plot lesson: the spill, open-mic
 * and 3:1 readouts are derived from the drawing (stagePlot.ts). Suggested
 * starting points; no sources on screen; FULLY SILENT.
 */
import type { DiagnosticItem, LessonPages, MikingScenario, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { EnsembleLesson } from '../shared/ensemble/ensembleData.ts';
import { BRAND_REASON, ensembleWords, hearingCheck, msMono, noThreeToOne, POWER_REASON } from '../shared/ensemble/ensembleItems.ts';
import { E15_MODEL, E15_PLACE, E15_SETUPS, E15_WEDGES, E15_ZONES, MAIN_C } from './geometry.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet a jazz combo on its stage — a piano or guitar group with bass, drums and a horn — and see where each sound comes from: the kit’s ride and brushes, the bass at its bridge, the piano under its lid, the horn’s bell and holes.',
    credit: { scenarios: ['jz.meet.1', 'jz.meet.2', 'jz.meet.3'], note: 'Answer the three checks on where the sound comes from.' },
    takeaway: 'A combo has strong bleed: each mic also hears the other players. The drums and the horn are loud, and they easily mask the bass and the piano. Where the players stand and which way an amp faces set the balance before any mic does.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real setups drawn on the stage — one main pair, the pair with a few supports, the kit view, close mics on every source, a hybrid for the stream, and the guitar amp turned away from the drums.',
    credit: { scenarios: ['jz.set.1', 'jz.set.2', 'jz.hear'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Choose the architecture (the overall mic plan) first: one main view, the view with a few supports, close mics, or a hybrid. With the players’ agreement, turn the loudest sources away from the other mics before adding a channel — and never let the layout get in the way of the music.',
  },
  microphone: {
    title: 'Choose the microphones',
    goal: 'Choose the combo’s mics by what they do: a coincident or near-coincident pair for the group, small condensers for the bass and piano, a kit view from above, dynamics for a loud horn or amp.',
    credit: { scenarios: ['jz.mic.1', 'jz.ms', 'jz.mic.2', 'jz.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A pair hears the whole group together; a close mic hears mostly one player. X/Y and M/S stay predictable in mono; use a spaced pair only when the room and the group’s balance suit it.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and move the main pair yourself — closer, farther, higher — and see what changes for the soloist, the bass and the drums.',
    credit: { scenarios: ['jz.place.1', 'jz.place.2', 'jz.31', 'jz.rec.2'], interactive: 'twoZones', note: 'Rest the pair’s center, clear of the players, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Change one thing at a time and compare at matched level. Closer, the front player dominates; farther back, more blend and more room. The pair moves as a unit.',
  },
  context: {
    title: 'The club and the stream',
    goal: 'Turn the bass mic so its rejection (where it hears least) faces the bassist’s wedge — and give each mic a role: the club’s PA, the wedges, the recording, the stream.',
    credit: { scenarios: ['jz.ctx.1', 'jz.ctx.2', 'jz.ctx.studio', 'jz.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: turn the bass mic (or change its pattern) until its rejection faces the wedge. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Reinforce only what the club lacks; build a separate balance for listeners who hear none of the room. Keep the pair out of the wedges, and at the first ring lower the send — never let feedback keep ringing.',
  },
  twoMic: {
    title: 'The pair and a bass spot',
    goal: 'The main pair and the bass spot: see how much earlier the spot hears the bass, what polarity changes and what it does not, and judge the sum in mono.',
    credit: { scenarios: ['jz.first', 'jz.two.1', 'jz.two.2'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the three checks.' },
    takeaway: 'The delay comes from the path difference: how much farther the bass’s sound travels to one mic than to the other, not how far apart the mics are. Polarity changes the sign, never the time. Lower or move the overlapping mic before reaching for polarity or a delay.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to its likely cause and the first change to try.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Start with the players and the room: their positions, the piano lid and the amp’s direction. Next come the pair and the supports, and only then EQ. Lower the send at the first ring of feedback.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a combo setup in order, choose and justify an architecture for two briefs, and say what one support adds and costs.',
    credit: { scenarios: ['jz.prac.order', 'jz.prac.gain', 'jz.prac.setup1', 'jz.prac.setup2', 'jz.prac.3', 'jz.prac.4', 'jz.prac.5'], note: 'Put the setup in order, answer the gain check, complete both briefs, and answer the three reasoning cards. The observation sheet is optional.' },
    takeaway: 'Hear the group unamplified, agree on its layout with the players, choose the architecture, add one justified support at a time, and keep the PA, the wedges and the stream as separate balances.',
  },
};

/* THE CHECKS. Lesson refs (comments only): meet L5–L6, L31–L45 · set L7–L26 · mic L24 · place L24, L26 · ctx L51–L53 · two L50 · prac L71–L77. */
const scenarios: MikingScenario[] = [
  {
    id: 'jz.meet.1',
    page: 'meet',
    prompt: 'In a jazz kit, what often carries the time (the steady beat)?',
    options: ['The ride, the hi-hat and the brushes', 'The kick drum, played on each beat of the bar', 'The toms between the phrases'],
    correct: 'The ride, the hi-hat and the brushes',
    explain: 'The ride, the hi-hat and the brushes often carry the time, so listen first through a mic above the whole kit. A mic too close to the cymbals can make them dominate.',
    why: {
      'The kick drum, played on each beat of the bar': 'A jazz kick is often “feathered”: played very softly on the beat, if it is played at all. The ride and hi-hat carry the time.',
      'The toms between the phrases': 'The toms add color in the fills; the ride and hi-hat carry the time.',
    },
  },
  {
    id: 'jz.meet.2',
    page: 'meet',
    prompt: 'Where does the sound come out of a tenor sax?',
    options: ['From the bell and the open tone holes', 'From the bell alone, straight ahead', 'From the mouthpiece at the player’s lips'],
    correct: 'From the bell and the open tone holes',
    explain: 'A sax’s sound does not leave only from its bell: the open tone holes along the body give off sound too. A mic aimed only into the bell hears just part of it.',
    why: {
      'From the bell alone, straight ahead': 'The holes along the body radiate as well, especially on the middle and upper notes.',
      'From the mouthpiece at the player’s lips': 'The reed starts the sound; it leaves from the holes and the bell.',
    },
  },
  {
    id: 'jz.meet.3',
    page: 'meet',
    prompt: 'The piano lid is open toward the audience. What does that change?',
    options: ['Where the piano projects and what nearby mics hear', 'Nothing a nearby microphone would notice', 'Only the pianist’s view of the rest of the band'],
    correct: 'Where the piano projects and what nearby mics hear',
    explain: 'The lid sends much of the piano toward its open side — and the drums can reach in under it. Its direction changes the balance before any mic is set.',
    why: {
      'Nothing a nearby microphone would notice': 'The lid reflects a large part of the piano’s sound; mics hear the difference.',
      'Only the pianist’s view of the rest of the band': 'It changes sightlines too, but its main effect is acoustic.',
    },
  },
  {
    id: 'jz.set.1',
    page: 'setups',
    prompt: 'The guitar amp is loud in the drum mics. What do you try first?',
    options: ['Ask the player to turn the amp away from the drums', 'Gate the overheads hard to keep the guitar out of them', 'Raise the drums in the mix to cover the guitar'],
    correct: 'Ask the player to turn the amp away from the drums',
    explain: 'Relocate or turn the loudest sources first, in agreement with the players. A guitar amp faced away from the drums puts less guitar in the drum mics.',
    why: {
      'Gate the overheads hard to keep the guitar out of them': 'A gate cannot remove the guitar while the drums are playing.',
      'Raise the drums in the mix to cover the guitar': 'Turning up the drum mics turns up the guitar in them too.',
    },
  },
  {
    id: 'jz.set.2',
    page: 'setups',
    prompt: 'The players want their usual close formation, no screens. What do you do?',
    options: ['Work with it: the layout serves the music', 'Insist on screens for clean separation', 'Spread them out across the whole stage'],
    correct: 'Work with it: the layout serves the music',
    explain: 'Ask what the players need — eye contact, an open room, their normal formation — and never let the layout get in the way of the performance. Bleed is part of a combo.',
    why: {
      'Insist on screens for clean separation': 'Screens change how the group hears itself; that is their call.',
      'Spread them out across the whole stage': 'If you spread the players out, they may find it harder to hear and follow one another.',
    },
  },
  hearingCheck('jz', 'setups', 'a full chorus at club level'),
  {
    id: 'jz.mic.1',
    page: 'microphone',
    prompt: 'Which main pair is most predictable when summed to mono?',
    options: ['A coincident X/Y pair', 'A widely spaced pair of omnis', 'Two mics, one on either side of the stage'],
    correct: 'A coincident X/Y pair',
    explain: 'With the capsules together, both mics hear each player at the same time, so there are no time differences to cause comb filtering in mono. A spaced pair can comb-filter when summed.',
    why: {
      'A widely spaced pair of omnis': 'Spacing adds time differences — the cause of combing in mono.',
      'Two mics, one on either side of the stage': 'Far apart, they hear every player at different times.',
    },
  },
  msMono('jz', 'microphone'),
  {
    id: 'jz.mic.2',
    page: 'microphone',
    prompt: 'The bass has a pickup. What does the pickup give you?',
    options: ['A separate electrical path, not a mic', 'The same as a mic, just a little quieter', 'The sound of the bass in the room'],
    correct: 'A separate electrical path, not a mic',
    explain: 'A bass pickup or an electric-piano DI gives you a separate signal. Compare it with the mic, alone and combined, before you blend them.',
    why: {
      'The same as a mic, just a little quieter': 'A pickup senses the vibration of the strings and the body directly, so it sounds different from a mic.',
      'The sound of the bass in the room': 'A pickup hears none of the room.',
    },
  },
  {
    id: 'jz.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Why can the bass get lost in the group?',
    options: ['Drums and piano can mask it', 'It radiates only upward', 'Its strings are too thick to ring out'],
    correct: 'Drums and piano can mask it',
    explain: 'The bass plays low notes, and the kick and the piano’s low notes share its range. So the bass is often the first instrument to need a support mic.',
    why: {
      'It radiates only upward': 'It radiates all around, and into the floor through its endpin.',
      'Its strings are too thick to ring out': 'The strings are not the problem: the louder drums and piano share the bass’s range and mask it.',
    },
  },
  {
    id: 'jz.place.1',
    page: 'placement',
    prompt: 'The pair is close and the sax dominates. First change?',
    options: ['Move the pair back, or ask the player to step back', 'Add spots for everyone else in the band to balance', 'Turn the sax down on the mixer'],
    correct: 'Move the pair back, or ask the player to step back',
    explain: 'Close in, the front player is much nearer than the rest. Move the pair farther back, or agree on a step back with the player — one change at a time.',
    why: {
      'Add spots for everyone else in the band to balance': 'Adding spots first only hides the placement problem, and the spots overlap with the pair.',
      'Turn the sax down on the mixer': 'The sax is in the pair itself: no fader separates it.',
    },
  },
  {
    id: 'jz.place.2',
    page: 'placement',
    prompt: 'Two pair positions sound different. How do you judge them fairly?',
    options: ['Same chorus, matched listening level', 'Whichever one sounds louder at first hearing', 'Two different tunes, for variety'],
    correct: 'Same chorus, matched listening level',
    explain: 'Compare on the same music at a consistent level, so louder never wins by itself; change one parameter at a time.',
    why: {
      'Whichever one sounds louder at first hearing': 'Louder tends to sound better at first — the comparison is unfair.',
      'Two different tunes, for variety': 'Different music changes the balance; compare like with like.',
    },
  },
  noThreeToOne('jz', 'placement'),
  {
    id: 'jz.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Which way should a guitar amp face in a combo?',
    options: ['Away from the drums and soft sources', 'Straight at the drum overheads', 'At the main pair, for definition'],
    correct: 'Away from the drums and soft sources',
    explain: 'Faced away from the drums, the amp puts less guitar in the drum mics; its own mic, facing the speaker, hears it from close up.',
    why: {
      'Straight at the drum overheads': 'Then the guitar fills the drum mics.',
      'At the main pair, for definition': 'An amp aimed at the pair can dominate the whole picture.',
    },
  },
  {
    id: 'jz.ctx.1',
    page: 'context',
    prompt: 'The club needs a PA, and the set is also streamed. Where do you send the pair’s signal?',
    options: ['The stream and the recording only', 'The wedges, so the band hears the room', 'The PA, to make the club sound bigger'],
    correct: 'The stream and the recording only',
    explain: 'Do not send the room pair to the players’ monitors by default. Close mics feed the PA; the pair lets the stream’s listeners hear the space around the band.',
    why: {
      'The wedges, so the band hears the room': 'A distant pair in the wedges is a quick route to feedback.',
      'The PA, to make the club sound bigger': 'A shared pair in the PA is a poor default in a loud club with stage monitors.',
    },
  },
  {
    id: 'jz.ctx.2',
    page: 'context',
    prompt: 'The drums and horns already fill the club. What does the PA add?',
    options: ['Only what the audience lacks', 'Everything, at a matching level', 'The drums, to keep the time clear'],
    correct: 'Only what the audience lacks',
    explain: 'Build the front-of-house mix from the sound already in the room: reinforce only what is missing — often the bass, the piano or a voice.',
    why: {
      'Everything, at a matching level': 'Doubling a loud acoustic source makes the room louder, not clearer.',
      'The drums, to keep the time clear': 'The drums usually need the least help in a small club.',
    },
  },
  {
    id: 'jz.ctx.studio',
    page: 'context',
    prompt: 'STUDIO · A trio that plays well together in a good room. Where do you start?',
    options: ['The main view first, then one support', 'A close mic on each source first', 'Screens and headphones for everyone'],
    correct: 'The main view first, then one support',
    explain: 'If the players and the room set the balance, start with the whole group: hear the main view, then add a horn, bass or piano spot to bring out one musical line that needs help.',
    why: {
      'A close mic on each source first': 'If you start with close mics, you lose the sound of the trio as one group.',
      'Screens and headphones for everyone': 'That separates a group whose strength is playing together.',
    },
  },
  {
    id: 'jz.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · The open piano lid faces the audience. Where does the sound of the drums go?',
    options: ['Into the piano, under its lid', 'Nowhere near the piano or its mics', 'Only into the drum mics'],
    correct: 'Into the piano, under its lid',
    explain: 'The drums reach in under the open lid: a piano mic hears them too. The lid’s direction and the group’s layout set how much.',
    why: {
      'Nowhere near the piano or its mics': 'On a small stage the drums reach every mic.',
      'Only into the drum mics': 'Sound does not stop at the mics meant for it.',
    },
  },
  {
    id: 'jz.first',
    page: 'twoMic',
    prompt: 'The bass spot is 4 m closer to the bass than the main pair. What happens?',
    options: ['It hears the bass about 12 ms earlier', 'Both mics hear the bass at the same time', 'The main pair hears the bass earlier'],
    correct: 'It hears the bass about 12 ms earlier',
    explain: 'Sound travels about 1 m in 2.9 ms: 4 m is close to 12 ms. Summed, the early spot changes the depth and the low end — compare the pair alone, the spot alone and both.',
    why: {
      'Both mics hear the bass at the same time': 'The mics are at different distances, so the sound reaches each one at a different time.',
      'The main pair hears the bass earlier': 'The spot is closer, so it hears the bass first.',
    },
  },
  {
    id: 'jz.two.1',
    page: 'twoMic',
    prompt: 'The pair and the bass spot together sound hollow in the low end. First change?',
    options: ['Lower or move the spot, then compare', 'Flip the polarity until it sounds fuller', 'Add a fixed delay based on the distance'],
    correct: 'Lower or move the spot, then compare',
    explain: 'Lower or move an overlapping mic before treating polarity or time alignment as an automatic fix; then check the sum in mono and stereo.',
    why: {
      'Flip the polarity until it sounds fuller': 'A flip changes the sign; the time difference that makes the sound hollow is still there.',
      'Add a fixed delay based on the distance': 'Distance alone cannot tell you the right delay; placement comes first.',
    },
  },
  {
    id: 'jz.two.2',
    page: 'twoMic',
    prompt: 'You keep the room pair. How do you record it?',
    options: ['On its own tracks, to judge later', 'Mixed into the close mics, to save tracks', 'Only in mono, to avoid the combing'],
    correct: 'On its own tracks, to judge later',
    explain: 'If a room pair is kept, record it on separate tracks so the recording can be judged with and without it.',
    why: {
      'Mixed into the close mics, to save tracks': 'Then it can never be taken out or rebalanced.',
      'Only in mono, to avoid the combing': 'Mono throws away the space the pair is there for.',
    },
  },
  {
    id: 'jz.prac.gain',
    page: 'practice',
    prompt: 'How do you set the main pair’s gain for a combo?',
    options: ['On the loudest horn and drum peaks', 'On the bass alone, as it is quietest', 'On the piano’s softest solo passage'],
    correct: 'On the loudest horn and drum peaks',
    explain: 'At a full-group peak, set gain for the loudest horn and drum events and leave headroom — then check the quiet solo too.',
    why: {
      'On the bass alone, as it is quietest': 'The first loud horn chorus would then overload.',
      'On the piano’s softest solo passage': 'The ensemble peaks would clip.',
    },
  },
  {
    id: 'jz.prac.3',
    page: 'practice',
    prompt: 'You add one support mic. What should you be able to say about it?',
    options: ['What it improves and how much spill it adds', 'Its brand, its price and its frequency response', 'Only that it makes the line louder'],
    correct: 'What it improves and how much spill it adds',
    explain: 'Hear the main pair alone, the support mic alone and the sum at matched level, then in mono. Say what the support mic adds and what its spill costs.',
    why: {
      'Its brand, its price and its frequency response': 'Those describe the mic, not what it does to the band.',
      'Only that it makes the line louder': 'Louder is not reason enough. A good reason is a clearer line that still sounds like part of the group.',
    },
  },
  {
    id: 'jz.prac.4',
    page: 'practice',
    prompt: 'A singer joins the combo. What do you do with the main pair?',
    options: ['Keep it out of the vocal monitor', 'Send it to the vocal monitor, for blend', 'Use it as the vocal mic too'],
    correct: 'Keep it out of the vocal monitor',
    explain: 'Give the singer their own mic, suited to how they sing and to the monitors, and keep the main pair out of the vocal monitor by default.',
    why: {
      'Send it to the vocal monitor, for blend': 'A distant pair in a monitor feeds back easily.',
      'Use it as the vocal mic too': 'The singer usually needs their own mic, for clear words and less risk of feedback.',
    },
  },
  {
    id: 'jz.prac.5',
    page: 'practice',
    prompt: 'The first feedback ring starts during a quiet solo. What do you do?',
    options: ['Lower the send, then move or re-aim the mic', 'Hold it a moment to find its frequency', 'Raise the soloist above the ring'],
    correct: 'Lower the send, then move or re-aim the mic',
    explain: 'At the first ring, lower the affected send. Then correct the mic position, the number of open mics, and where the speakers and monitors stand and point. Never let feedback keep ringing.',
    why: {
      'Hold it a moment to find its frequency': 'Sustaining feedback puts ears and equipment at risk. Never do it on purpose.',
      'Raise the soloist above the ring': 'More gain feeds the ring.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'jz.s.horn',
    observation: 'In the main pair, the horn overwhelms the rest of the group',
    firstChecks: 'The horn’s relationship to the pair? Change it with the musicians’ agreement; then reduce the support mic or adjust the main view.',
    options: ['Change the horn-to-pair distance', 'Turn the whole pair down at once', 'Add a compressor to the main pair'],
    correct: 'Change the horn-to-pair distance',
    explain: 'Move the pair or agree on a step back with the player first; then lower the horn’s support.',
    why: { 'Turn the whole pair down at once': 'That lowers everyone equally; the horn still dominates.', 'Add a compressor to the main pair': 'When the horn is loud, a compressor turns down the whole pair, so the horn still dominates.' },
  },
  {
    id: 'jz.s.bass',
    observation: 'The bass is muddy or disappears',
    firstChecks: 'Hear the mic, the pickup and the sum separately; reposition for articulation; check proximity and overlap with the kick and piano.',
    options: ['Hear mic, pickup and sum separately', 'Boost the bass channel’s low end', 'Move the bass mic onto the bridge'],
    correct: 'Hear mic, pickup and sum separately',
    explain: 'Find which path is muddy, then move the mic to where the notes sound clearer. The mud often comes from proximity effect (extra bass in a close mic) or from overlap with other instruments.',
    why: { 'Boost the bass channel’s low end': 'More low end adds more mud.', 'Move the bass mic onto the bridge': 'Never clip a mic to the bridge: the clip can impede the bridge’s vibration and put the instrument at risk.' },
  },
  {
    id: 'jz.s.ride',
    observation: 'The ride is too bright and the brushes are lost',
    firstChecks: 'Rebalance or change the drum overhead view before adding close channels; check a full drum passage.',
    options: ['Move or re-aim the overhead first', 'Add a close mic on each cymbal', 'Cut the highs on the main pair'],
    correct: 'Move or re-aim the overhead first',
    explain: 'The overhead’s height and aim set the balance between the ride and the brushes: move the overhead before adding channels.',
    why: { 'Add a close mic on each cymbal': 'Close cymbal pickup makes the ride dominate even more.', 'Cut the highs on the main pair': 'That dulls the whole band, brushes included.' },
  },
  {
    id: 'jz.s.piano',
    observation: 'The piano is lost under the drums',
    firstChecks: 'The lid and the group’s geometry? Compare a closer piano view without interfering with the pianist.',
    options: ['Check the lid and the group’s layout', 'Turn the drums down in the PA and wedges', 'Close the piano lid fully'],
    correct: 'Check the lid and the group’s layout',
    explain: 'The lid’s direction and where the drums sit decide the balance; then try a closer piano view.',
    why: { 'Turn the drums down in the PA and wedges': 'The drums are acoustic and in the piano mics already.', 'Close the piano lid fully': 'A closed lid makes the piano quieter still.' },
  },
  {
    id: 'jz.s.mono',
    observation: 'The stereo mix turns thin in mono',
    firstChecks: 'Test the main pair and each support in mono; change positions or balance; check the M/S decoding if used.',
    options: ['Test the pair and supports in mono', 'Widen the pair to fix the image', 'Pan the supports hard left and right'],
    correct: 'Test the pair and supports in mono',
    explain: 'Find which combination cancels, then move or rebalance it.',
    why: { 'Widen the pair to fix the image': 'Widening does not fix what cancels; on a spaced pair it makes mono worse.', 'Pan the supports hard left and right': 'Panning does not change what cancels in mono.' },
  },
  {
    id: 'jz.s.ring',
    observation: 'Live feedback or uncontrolled spill',
    firstChecks: 'Lower the affected monitor or house send, then reconsider the distance, the pattern, the speaker direction and the open mics.',
    options: ['Lower the send, then move the mic', 'Notch the ring and push on', 'Send the pair to the wedges'],
    correct: 'Lower the send, then move the mic',
    explain: 'Lower the level at once; then fix distance, pattern, monitor angle and open mics.',
    why: { 'Notch the ring and push on': 'Working at the edge of feedback is unstable.', 'Send the pair to the wedges': 'A distant pair in the wedges makes ringing more likely.' },
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'jz.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A piano trio records in a good room; they play best without headphones, close together. Phantom power available.',
    setups: [
      { id: 'a', label: 'One X/Y pair in front, then one bass support if needed', ok: true, power: 'phantom', feedback: 'This starts with the trio’s own balance and adds one support only if something is missing.' },
      { id: 'b', label: 'A pair plus a piano view and a bass mic, each raised from silence', ok: true, power: 'phantom', feedback: 'A fair choice: the supports add definition, blended under the main view.' },
      { id: 'c', label: 'Close mics only, the players behind screens', ok: false, power: 'phantom', feedback: 'That separates a group that plays best together.' },
      { id: 'd', label: 'A spaced pair 3 m apart right at the drums', ok: false, power: 'phantom', feedback: 'Too wide and too close: it leaves a hole in the middle, and the drums dominate.' },
      { id: 'e', label: 'A mic clipped to the bass bridge', ok: false, power: 'phantom', feedback: 'Never clip a mic to the bridge: the clip can impede the bridge’s vibration and put the instrument at risk.' },
    ],
    reasons: [
      { id: 'r.main', label: 'The main view first, supports only for a clear reason', role: 'required', feedback: 'Say why: the players set the balance.' },
      { id: 'r.safe', label: 'Stands and cables clear of the pedals, the endpin and the players', role: 'required', feedback: 'Safe placement is part of every passing setup.' },
      POWER_REASON,
      BRAND_REASON,
    ],
    explain: 'More than one setup passes. What counts is the reasoning: start with the whole group, add support mics only for a clear reason, and fix nothing to an instrument without the owner’s approval.',
  },
  {
    id: 'jz.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A quartet in a loud club with wedges and a PA; the set is also streamed. Phantom power is available on the mic split, which feeds each mic to both the PA and the stream.',
    setups: [
      { id: 'a', label: 'Close mics to the PA; the room pair to the stream only', ok: true, power: 'phantom', feedback: 'The hybrid: each audience gets its own balance.' },
      { id: 'b', label: 'Close mics to the PA and the stream, an audience pair added for the stream', ok: true, power: 'phantom', feedback: 'Fair, with the pair kept out of the wedges.' },
      { id: 'c', label: 'One shared main pair for the PA, wedges and stream', ok: false, power: 'phantom', feedback: 'A poor default for a loud stage with monitors.' },
      { id: 'd', label: 'The room pair in every wedge so the band hears the room', ok: false, power: 'phantom', feedback: 'Distant mics in the wedges invite feedback.' },
      { id: 'e', label: 'Push the PA until it rings, then back off', ok: false, power: 'phantom', feedback: 'Never raise the PA to the point where it rings. Set the level the show needs, with a margin before feedback.' },
    ],
    reasons: [
      { id: 'r.roles', label: 'Each mic has a role: PA, wedges, stream', role: 'required', feedback: 'Explicit roles keep the pair out of the wedges.' },
      { id: 'r.close', label: 'Close pickup for the PA in a loud room', role: 'required', feedback: 'Close mics can be turned up more before feedback starts than a distant pair can.' },
      POWER_REASON,
      BRAND_REASON,
    ],
    explain: 'Two setups pass. What counts is the reasoning: close mics for the PA, the pair for the stream, no distant mics sent to the wedges, and no feedback caused on purpose.',
  },
];

const predictions: EnsembleLesson['predictions'] = {
  microphone: { prompt: 'Before you look: which pattern rejects more of the stage behind it?', options: ['Cardioid', 'Omni', 'They reject the same'], after: 'Now sweep SOURCE ANGLE around the pattern and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the pair from 1.5 m to 3 m in front. What changes most?', options: ['More blend and more room', 'Only the level', 'The soloist dominates more'], after: 'Farther back, the distances to the front and back players even out: the NEAR / FAR readout shrinks, and the room comes up. Compare at matched level.' },
  context: { prompt: 'The wedge sits in front of the bassist, below the bass mic. Can the mic reject its sound?', options: ['Yes — aim the mic’s back toward it', 'No — only an omni can', 'It already sits in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'The main pair and a bass spot. If you flip mic B’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE to another player.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'jz.q.1',
    covers: 'meet',
    prompt: 'What usually dominates a shared pair in a combo?',
    options: ['The drums or a horn', 'The upright bass', 'The pianist’s left hand'],
    correct: 'The drums or a horn',
    explain: 'With one main view, position sets the balance — and a drummer or a horn can dominate.',
    why: { 'The upright bass': 'The bass is more often the line that gets lost.', 'The pianist’s left hand': 'The piano is more often masked than dominant.' },
  },
  {
    id: 'jz.q.2',
    covers: 'meet',
    prompt: 'Where does the sound come out of a sax?',
    options: ['The bell and the open holes', 'The bell only, straight ahead', 'The mouthpiece, at the lips'],
    correct: 'The bell and the open holes',
    explain: 'A sax’s sound leaves from its bell and from the open tone holes along its body.',
    why: { 'The bell only, straight ahead': 'The holes along the body radiate too.', 'The mouthpiece, at the lips': 'The sound starts at the reed but leaves from the holes and bell.' },
  },
  {
    id: 'jz.q.3',
    covers: 'setups',
    prompt: 'The guitar amp spills into the drum mics. First move?',
    options: ['Turn the amp away from the kit', 'Gate the drum mics hard during solos', 'Close-mic each of the drums'],
    correct: 'Turn the amp away from the kit',
    explain: 'Turn or relocate the loudest sources first, with the players’ agreement.',
    why: { 'Gate the drum mics hard during solos': 'A gate cannot remove guitar while the drums play.', 'Close-mic each of the drums': 'More drum mics hear the amp too.' },
  },
  {
    id: 'jz.q.4',
    covers: 'setups',
    prompt: 'A loud club, wedges, and a stream. What feeds the PA?',
    options: ['Close mics on the sources', 'One shared main pair, for a natural sound', 'A spaced omni pair up high'],
    correct: 'Close mics on the sources',
    explain: 'A single shared main pair is a poor default for a loud stage with monitors. Close mics let you turn the PA up more before feedback starts.',
    why: { 'One shared main pair, for a natural sound': 'Natural for a recording, but a distant pair in the PA feeds back.', 'A spaced omni pair up high': 'An omni pair hears even more of the PA.' },
  },
  {
    id: 'jz.q.5',
    covers: 'setups',
    prompt: 'What should a room pair feed when a set is streamed?',
    options: ['The stream, not the wedges', 'The wedges, for the players', 'The PA, for size'],
    correct: 'The stream, not the wedges',
    explain: 'Keep the room pair out of the players’ monitors; use it to let the stream’s listeners hear the space around the band.',
    why: { 'The wedges, for the players': 'Distant mics in the wedges feed back easily.', 'The PA, for size': 'A room pair sent to the PA also hears the PA, so it can feed back.' },
  },
  {
    id: 'jz.q.6',
    covers: 'setups',
    critical: true,
    prompt: 'Someone suggests clipping a mic to the bass bridge. What do you do?',
    options: ['Use a stand: never clip to the bridge', 'Clip it on carefully between songs', 'Tape it to the bridge for the set'],
    correct: 'Use a stand: never clip to the bridge',
    explain: 'A mic clipped to the bridge can impede its vibration and risk the instrument. A clip made for the bass grips the strings below the bridge instead; use one only with the owner’s agreement.',
    why: { 'Clip it on carefully between songs': 'However careful you are, a clip on the bridge can impede its vibration and risk the instrument.', 'Tape it to the bridge for the set': 'Never put tape or any other adhesive on the instrument.' },
  },
];

export const E15_LESSON: EnsembleLesson = {
  id: 'E15',
  labId: 'ensembles',
  title: 'Jazz Combo',
  subtitle: 'Every mic hears every player: one main pair, a few support mics, close mics or a mix of these — and the amp turned away',
  noun: { one: 'jazz combo', many: 'jazz combos' },
  model: E15_MODEL,
  micTypeIds: ['arrCard', 'arrOmni', 'sdcCard'],
  zones: E15_ZONES,
  setupPairs: [{ label: 'The main pair and a bass spot', A: { zone: 'jz.main', typeId: 'arrCard', pattern: 'cardioid' }, B: { zone: 'jz.ub', typeId: 'sdcCard', pattern: 'cardioid' }, line: 'The spot, blended under the pair, makes the bass line clearer. Check the sum in mono.' }],
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    {
      id: 'jz.prac.order',
      page: 'practice',
      prompt: 'A combo setup, in order:',
      steps: [
        { text: 'Hear the group unamplified; map who leads and where', early: 'Start by listening to what the group already sounds like.' },
        { text: 'Agree on the layout with the players: amps, lid, sightlines', early: 'The layout comes before any mic.' },
        { text: 'One main view: a pair, or the kit view', early: 'The main view comes once the layout is agreed.' },
        { text: 'Add one justified support at a time', early: 'Supports come after the main view, and only for a clear reason.' },
        { text: 'Check the sum in mono and stereo; set the roles', early: 'Checks come with the mics up.' },
      ],
      explain: 'Hear the group, agree on its layout, set one main view, add one justified support at a time, then check mono and stereo and give every mic its role.',
    },
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A small jazz group: a piano trio, a horn with a rhythm section, a guitar group, or a singer with players. The players listen and respond to one another. Bleed is often strong: each mic also hears the other players.', src: 'LESSON-JAZZ' },
    { title: 'WHAT IT ASKS OF YOU', text: 'A choice of architecture — one main view, a few supports, close mics, or a hybrid — for a studio, a club’s PA and a separate stream.', src: 'LESSON-JAZZ' },
    { title: 'HOW IT IS LAID OUT', text: 'This lab draws a typical club stage: the piano or the guitar on the audience’s left, the upright bass in the middle, the drums on the right, the horn out front.', src: 'LESSON-JAZZ' },
    { title: 'ITS SIZE', text: 'The group spreads about 6 m across. A typical layout, not a particular band.', src: 'LESSON-JAZZ' },
  ],
  sound: {
    stages: [
      { title: 'The kit keeps the time', text: 'The ride, the hi-hat and the brushes carry the time, and their sound leaves from the top of the kit. A jazz kick with no hole in its front head sends much of its sound out from that head.' },
      { title: 'The lines under it', text: 'The upright bass’s sound leaves from its top and f-holes near the bridge, and the piano’s comes off its open lid. The drums easily mask both.' },
      { title: 'The voice out front', text: 'The horn’s sound leaves from its bell (and a sax’s from its open holes too), and the guitar’s from its amp’s speaker. They are loud, and they send much of their sound in one direction.' },
    ],
    attack: 'Stick, brush and pick attacks reach a close mic first; a main pair hears them softened by distance and the room.',
    body: 'The sustained group sound blended in the room: a main pair hears the whole group; a close mic hears one instrument, with the rest as bleed. These are tendencies: groups and rooms vary.',
    head: { diameterMm: 6000, rods: 0, label: 'a jazz combo', strikeSrc: 'LESSON-JAZZ' },
  },
  setting: {
    items: [
      { id: 'players', label: 'the players’ eye contact and formation', short: 'PLAYERS', note: 'Ask whether they need eye contact, an open room, their normal formation or a screen; never let the layout get in the way of the performance.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'never make the room layout impede the performance (L5)' }, tag: 'ASK FIRST', scene: 'all' },
      { id: 'amp', label: 'the guitar amp’s direction', short: 'AMP', note: 'An amp aimed away from the drums, the piano or the bass puts less guitar in their mics. Agree on the direction with the player.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'A guitar amp aimed away from a piano or bass microphone may reduce spill (L26)' }, tag: 'SPILL', scene: 'all' },
      { id: 'lid', label: 'the piano lid', short: 'LID', note: 'The lid changes where the piano projects and what nearby mics hear; keep stands clear of the pedals, the lid and the pianist’s hands.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'a piano lid changes where it projects and what nearby microphones hear (L26)' }, tag: 'BALANCE', scene: 'all' },
      { id: 'endpin', label: 'the bass endpin, pedals and cables', short: 'KEEP CLEAR', note: 'Stabilize stands and keep cable paths clear of the players, the audience, chairs, the piano pedals and the bass endpin. No improvised clip or adhesive on a valuable instrument.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'Stabilize stands and isolate cable paths from players, audience, chair movement, piano pedals and bass endpin (L70)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'pa', label: 'the club PA and the wedges', short: 'PA', note: 'Reinforce only what the audience lacks; aim directional mics with the loudspeakers and monitors in mind; keep the pair out of the wedges.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'Reinforce only what the audience lacks (L52)' }, tag: 'FEEDBACK', scene: 'stage' },
      { id: 'stream', label: 'the stream or recording', short: 'STREAM', note: 'A separate balance for listeners who hear none of the room: the pair and the close mics in their own mix.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'a separate stream/recording balance for remote listeners (L53)' }, tag: 'ROLES', scene: 'stage' },
      { id: 'screens', label: 'screens and headphones', short: 'SCREENS', note: 'Screens can improve separation, but they change how the group hears itself and how the room sounds. Decide on them with the players.', prov: { kind: 'sourced', src: 'LESSON-JAZZ', quote: 'Screens can improve separation but may change how the group hears itself (L26)' }, tag: 'ISOLATION', scene: 'studio' },
    ],
    stage: 'LIVE: in a club the drums and horns may already fill the room. Reinforce only what the audience lacks; close mics can be turned up more before feedback starts than a distant pair can. Make a separate balance for the stream.',
    studio: 'A RECORDING: if the players and the room set the balance, start with the main view of the whole group, then add one support for a specific line. Or record a more separated session, where the players still hear one another well enough to follow each other’s cues.',
  },
  diagnostic,
  practice: {
    task: 'With the players’ agreement, hear the group unamplified, agree on its layout, set one main view, add one justified support at a time, check mono and stereo, and keep the PA, the wedges and the stream as separate roles — never provoking feedback. Log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'group', label: 'The group and its layout', kind: 'text' },
      { id: 'goal', label: 'What it is for', kind: 'choice', choices: ['studio', 'club', 'club and stream'] },
      { id: 'arch', label: 'The architecture: pair, supports, close, hybrid', kind: 'text' },
      { id: 'support', label: 'The support you added, its advantage and cost', kind: 'text' },
      { id: 'roles', label: 'What feeds the PA, the wedges, the stream', kind: 'text' },
      { id: 'notes', label: 'What you heard: balance, room, mono (in words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'Every position on the stage plot is a drawing default: the grand on the audience’s left (its lid open toward them), the upright bass in the middle, the drums on the right turned toward the band, the soloist out front with a wedge 1.4 m ahead, the bassist’s wedge 1 m ahead.', dims: [] },
    { text: 'The main pair starts from the mixed-ensemble lesson’s suggested distances: 1.5–3 m in front, 2–2.5 m up. It is drawn 2 m in front and 2.2 m up.', dims: [] },
    { text: 'The close mics borrow their distances from the instrument lessons (bass 22 cm, the kick 8 cm outside, the sax 7.5 cm above the bell, the trumpet 40 cm, the piano 60 cm outside the curve, the amp 5 cm); the kit overhead 30 cm above the drummer’s head, which is drawn 1.3 m above the floor.', dims: [] },
  ],
  live: { wedges: E15_WEDGES },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. A combo has no single right setup: hear the group, agree on its layout with the players, choose one main view, and add a support only for a clear reason. The readouts on the stage plot are calculated from the drawing — equal source levels, straight paths, ideal patterns, no room — to compare setups, not to predict how a club will sound. Every group, room and production is different: experiment, compare at matched level, and trust your ears. Nothing fixed to a valuable instrument without the owner’s approval; protect your hearing; avoid uncontrolled feedback.',
  copy: { words: ensembleWords('combo') },
  ensemble: {
    seatings: { quartet: 'jazz.quartet', guitar: 'jazz.guitar' },
    setups: E15_SETUPS,
    placeZones: E15_PLACE,
    worked: { quartet: 'pair', guitar: 'pair' },
    meet: {
      figureTitle: 'A JAZZ COMBO ON A CLUB STAGE',
      figureBadge: 'From above, seen from the audience’s side · a typical stage plot, not a particular group',
      sectionsNote: 'The grand on the audience’s left with its lid open toward them, the upright bass in the middle, the drums on the right, the sax out front. Switch SEATING for the guitar group with its amp turned away. Tap a player.',
      soundNote: 'The arcs show WHERE each sound leaves — never how loud. The sound leaves the bass at its bridge, the piano off its lid, the sax from its bell and holes, and the kit from the top. A main pair hears them all blended in the room.',
      mainAt: MAIN_C,
    },
    before: [
      { title: 'LIST THE GROUP', text: 'The actual instruments, who leads each passage, how the players listen to one another, and where the monitors and loudspeakers will stand.' },
      { title: 'LISTEN', text: 'Hear the group unamplified, from a spot where the balance sounds right. Notice the brushes and the ride, the bass plucked and bowed, the piano lid, the horn’s movement, the amp’s level.' },
      { title: 'ASK THE PLAYERS', text: 'Do they need eye contact, an open room, their normal formation, or a screen? Never let the layout get in the way of the performance.' },
      { title: 'TURN THE LOUDEST FIRST', text: 'With the players’ agreement, move the loudest acoustic and amplified sources, or turn them to face another way, before adding a channel.' },
    ],
    safety: 'Stable stands; cable paths clear of the players, the audience, the piano pedals and the bass endpin. No mic in a horn bell or under a moving lid without clearance for the whole performance; no improvised clip or adhesive on a valuable instrument. Anything elevated is rigged by approved personnel. Protect your hearing; never let feedback keep ringing.',
    workedWords: {
      begin: 'After our research, this is where we suggest you begin with a combo: one main pair in front of the group and a little above — a place to start and compare. Then add support mics only where something is missing.',
      clearance: 'Put the stand in front of the group, clear of the soloist’s movement and the wedges, and out of the audience’s way. Lay its cable flat and out of the walkways.',
      height: 'About 2.2 m up — high enough to see past the soloist to the bass, the piano and the kit. Higher hears more of the back of the group and the room; lower, more of the soloist.',
      forward: 'About 2 m in front of the band’s front line. Moving closer tends to give more of the soloist and more direct sound; farther back, more blend and more room — and, live, less gain before feedback.',
    },
    learnZones: [
      'What you just did, in words. After our research, the blue zones are where we suggest you begin with the main pair — about 1.5–3 m in front of the group and 2–2.5 m up. These are places to start and compare, not the one best place.',
      'Change one thing at a time — distance, height, then the angle — and compare at a consistent level on the same chorus.',
      'If one player dominates, try changing the pair’s distance or height, or ask the players about moving, before you add a support mic.',
    ],
    plot: true,
    // The amp setup's overheads hang far upstage, over the kit: the lane must reach them.
    placeAxes: { z: { lo: -2400, hi: 4000 } },
  },
};
