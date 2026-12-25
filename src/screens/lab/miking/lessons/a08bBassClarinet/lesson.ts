/**
 * A08b BASS CLARINET — the lesson's pages as DATA (blueprint §7). The words
 * come from the owner's lesson (docs/labs/miking/source_text/Bass-Clarinet-
 * Miking-Technique.txt, "L<n>" in COMMENTS only) with the fixes in
 * CORRECTIONS_LOG.md (A8B-01 …) applied: MDAT's 2–4 ft replaces "no sourced
 * bass-clarinet number" (L14, L28); the supercardioid's nulls sit toward the
 * rear near 125°, not at the sides (L39); the soprano clarinet's 15–20 cm is
 * not transferred (L26, kept); the clip's angle stays a testable inference.
 *
 * OWNER RULING 2026-10-04: suggested starting points, never dogma; no
 * source, brand or model in learner text; no badges.
 */
import type { DiagnosticItem, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import type { LessonCopy } from '../../engine/model/copy.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, bellBoomSymptom, clearReason, clipThreatSymptom, docReason, feedbackSymptom, filterSymptom, firstHoleCheck, gainCheck, hearingCheck, hearingDiag, keyNoiseSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, superNull, type WindWords } from '../shared/woodwinds/windItems.ts';
import { windExtra, type WindLesson } from '../shared/woodwinds/windLesson.ts';
import { BASS_CLARINET_MODEL, LAYOUTS, SPEC } from './geometry.ts';
import { BASS_CLARINET_ZONES } from './model.ts';

const W: WindWords = { noun: 'bass clarinet', player: 'bass clarinetist', end: 'the bell', exciter: 'the reed', moving: 'the hands, the bell and the floor peg' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the bass clarinet',
    goal: 'Get to know the bass clarinet (to low E♭, or extended to low C): what it is, where you meet it, what it does in the music, and its parts, before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A single reed on a curved neck drives a long cylindrical tube that bends at the bottom into an upturned bell. Its sound is a blend of the bell and the open holes; the player sits with it between the knees, and a floor peg carries its weight.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a breath becomes a bass clarinet note — the reed, the long air column, the first open hole, the upturned bell — and where the sound leaves.',
    credit: { scenarios: ['bcl.snd.1', 'bcl.snd.2', 'bcl.snd.3'], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'Like a saxophone, the bass clarinet radiates a blend of bell and tone holes. Which of the two is stronger changes with the note and the player’s angle. The upper register sounds a twelfth (an octave and a fifth) higher, as on the clarinet.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know how the bass clarinet sits between the knees on its peg, and where the neck, the hands and the bell are. Know the section around it, what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['bcl.set.1', 'bcl.set.2', 'bcl.set.3'], note: 'Answer the three checks.' },
    takeaway: 'Keep stands and cables clear of the peg, the chair, the neck, the hands and the bell. Ask which model it is and what the lowest note in the part is, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the bass clarinet by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['bcl.mic.1', 'bcl.mic.2', 'bcl.mic.3', 'bcl.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A smooth-response condenser on a stand hears the bell-and-holes blend; a miniature on a clip made for the instrument moves with it. Both need phantom power. A very narrow pattern can make the blend uneven.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — 0.6–1.2 m in front, aimed at the middle — then compare the body-and-bell blend and a bell-favoring view.',
    credit: { scenarios: ['bcl.place.1', 'bcl.place.2', 'bcl.place.3', 'bcl.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'Begin far enough away to hear the whole instrument, then move in. A body-and-bell blend, a bell-favoring view and a clip are comparisons for different goals. The lowest note in the part helps decide which one works.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do, especially in the low register.',
    credit: { scenarios: ['bcl.ctx.1', 'bcl.ctx.2', 'bcl.ctx.studio', 'bcl.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear, near 125° from its front, not at its sides. Real nulls are shallow, and often shallowest in the lows the bass clarinet plays. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a bell mic and a keywork mic — or a spot and the main pair — can sound hollow together, and what the polarity switch does and does not change.',
    credit: { scenarios: ['bcl.two.1', 'bcl.two.2', 'bcl.two.3', 'bcl.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics hear the bass clarinet at different times, and moving either changes the interaction. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay. Judge in mono, at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — where the mic points, its distance, the filter, the peg and the stand, the mount — before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one bass clarinet mic in the right order, choose and justify one setup for a studio overdub and one for a loud stage, and say what would justify a second mic.',
    credit: { scenarios: ['bcl.prac.order', 'bcl.prac.gain', 'bcl.prac.setup1', 'bcl.prac.setup2', 'bcl.prac.3', 'bcl.mix.1', 'bcl.mix.2', 'bcl.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real bass clarinet.' },
    takeaway: 'To pass, check the model and its lowest note, give the mic a view of the bell AND the holes, keep the gear clear of the peg, neck, hands and bell, use the right power and level, and explain polarity versus delay correctly. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: bcl.snd.* L6 · bcl.set.* L7, L8
 * · bcl.mic.* L26, L40 · bcl.place.* L28-L31 · bcl.ctx.* L39 · bcl.two.* L35 ·
 * bcl.prac.* / bcl.mix.* L73-L77. */
const scenarios: MikingScenario[] = [
  {
    id: 'bcl.snd.1',
    page: 'sound',
    prompt: 'How does a bass clarinet’s sound leave the instrument?',
    options: ['Only from the bell, which points up and forward', 'A blend of the bell and the tone holes, like a saxophone', 'Only from the holes, as the bell is too wide to radiate'],
    correct: 'A blend of the bell and the tone holes, like a saxophone',
    explain: 'Its bell and its holes both contribute, and which of the two is stronger changes with the note and the player’s angle. Treat the two as one source, and test the mic with the whole part.',
    why: {
      'Only from the bell, which points up and forward': 'The bell is one part of the blend; the open holes carry much of each note.',
      'Only from the holes, as the bell is too wide to radiate': 'A wide bell radiates well; the lowest notes leave mainly there.',
    },
  },
  firstHoleCheck('bcl.snd.2', W),
  {
    id: 'bcl.snd.3',
    page: 'sound',
    prompt: 'A low C model reaches three semitones lower than a low E♭ model. What makes that possible?',
    options: ['More tube: a longer lower joint and a deeper bow', 'A thicker reed that vibrates more slowly', 'A wider bell that lowers each of its notes by itself'],
    correct: 'More tube: a longer lower joint and a deeper bow',
    explain: 'A lower note needs a longer sounding tube; three semitones lower needs about one-fifth more tube. The extension has its own keys. When a part uses it, the mic and any filter must keep those lowest notes.',
    why: {
      'A thicker reed that vibrates more slowly': 'The air column sets the pitch; the reed follows it.',
      'A wider bell that lowers each of its notes by itself': 'The bell shapes the lowest notes; their pitch comes from the tube’s length.',
    },
  },
  hearingCheck('bcl.set.1', W),
  {
    id: 'bcl.set.2',
    page: 'setting',
    prompt: 'Which part of the bass clarinet can carry thumps to a mic through the floor?',
    options: ['The curved metal neck at the top', 'The floor peg under the bow', 'The reed in the player’s mouth'],
    correct: 'The floor peg under the bow',
    explain: 'The peg rests on the floor. A knock on the peg, or a foot tapping on the same floor, can send thumps up the stand to a mic. Keep stands and cables off the peg’s path (the peg and the floor right around it), and isolate the stand.',
    why: {
      'The curved metal neck at the top': 'The neck is at the player’s mouth, nowhere near the floor.',
      'The reed in the player’s mouth': 'The reed makes the note; the thumps come up through the floor.',
    },
  },
  {
    id: 'bcl.set.3',
    page: 'setting',
    prompt: 'Before placing any mic, what do you ask a bass clarinetist?',
    options: ['Which model, and the lowest note the part really uses', 'Only how loud the loudest passage of the part will be', 'Nothing yet: the starting point already says where'],
    correct: 'Which model, and the lowest note the part really uses',
    explain: 'Some models reach low C, others stop at E♭. The lowest note of the part decides how well the mic must hear the bell and how high you may set a high-pass filter.',
    why: {
      'Only how loud the loudest passage of the part will be': 'Level matters for gain, but the model and the lowest note decide placement and filtering.',
      'Nothing yet: the starting point already says where': 'A starting point says where to begin; the model and the part say whether it works.',
    },
  },
  {
    id: 'bcl.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Where does a bass clarinet’s sound leave?',
    options: ['A blend of the bell and the open holes', 'The reed, back toward the player', 'The neck, where it curves to the lips'],
    correct: 'A blend of the bell and the open holes',
    explain: 'The upturned bell and the open holes both radiate, and their balance changes with the note — so a mic aims at the blend.',
    why: {
      'The reed, back toward the player': 'The reed starts the sound; it leaves from the bell and the open holes.',
      'The neck, where it curves to the lips': 'The neck carries the air column; it has no tone holes, and little sound leaves it.',
    },
  },
  {
    id: 'bcl.mic.1',
    page: 'microphone',
    prompt: 'Why can a very narrow pattern sound uneven on a bass clarinet?',
    options: ['It favors one part, but the sound leaves from several', 'It cannot hear frequencies below 100 Hz', 'It needs much more gain than the other patterns need'],
    correct: 'It favors one part, but the sound leaves from several',
    explain: 'The sound leaves from the bell and from holes along the body, and the loudest spot changes from note to note. A narrow pattern favors one part, so the tone color shifts.',
    why: {
      'It cannot hear frequencies below 100 Hz': 'A pattern does not cut the lows away; it chooses directions.',
      'It needs much more gain than the other patterns need': 'Pattern and gain are separate; what matters here is which part the mic hears.',
    },
  },
  {
    id: 'bcl.mic.2',
    page: 'microphone',
    prompt: 'Does a soprano clarinet’s 15–20 cm starting point carry over to a bass clarinet?',
    options: ['Yes — the whole clarinet family shares one distance', 'No — begin farther back and compare bell and holes', 'Yes, if it is measured from the bell instead'],
    correct: 'No — begin farther back and compare bell and holes',
    explain: 'That figure is for the straight soprano clarinet. A bass clarinet radiates differently: begin far enough away to hear the whole instrument, then move in while comparing the bell and the holes.',
    why: {
      'Yes — the whole clarinet family shares one distance': 'The bass clarinet is larger and radiates like a saxophone; the soprano’s number does not transfer.',
      'Yes, if it is measured from the bell instead': 'Measuring from the bell gives a bell-only view, not the blend.',
    },
  },
  {
    id: 'bcl.mic.3',
    page: 'microphone',
    prompt: 'Your only spare input has no phantom power. Can you use the miniature clip mic there?',
    options: ['Yes — the bell clip carries its power', 'No — it needs phantom power too', 'Yes, if the cable is kept short enough'],
    correct: 'No — it needs phantom power too',
    explain: 'Both of this page’s mics are condensers: the stand mic needs phantom power, and the miniature needs it through its adapter. Find a powered input.',
    why: {
      'Yes — the bell clip carries its power': 'A clip is a mount. The miniature still needs phantom power through its adapter.',
      'Yes, if the cable is kept short enough': 'Cable length does not power a condenser.',
    },
  },
  {
    id: 'bcl.place.1',
    page: 'placement',
    prompt: 'Where is a body-and-bell blend mic aimed?',
    options: ['Straight down the bell’s throat, from above', 'At the span from the lower body to the bell', 'At the curved neck, near the player’s mouth'],
    correct: 'At the span from the lower body to the bell',
    explain: 'In front and a little to the side, aimed into the space between the lower keys and the bell, the mic hears both parts of the blend — then move in or out by ear.',
    why: {
      'Straight down the bell’s throat, from above': 'Aimed down the throat, the mic hears mostly the bell and the lowest notes.',
      'At the curved neck, near the player’s mouth': 'The neck has no tone holes; the sound leaves lower down.',
    },
  },
  {
    id: 'bcl.place.2',
    page: 'placement',
    prompt: 'You move the mic toward the bell. The low notes jump forward and the high passages sound thin. What do you try?',
    options: ['Turn the high frequencies up to match the lows', 'Aim toward the keys, or back off a little', 'Ask the player to play the low notes softer'],
    correct: 'Aim toward the keys, or back off a little',
    explain: 'A bell-favoring view is one tonal option. If it unbalances the range, aim toward the keywork or add distance so the holes join in again — then replay the whole part.',
    why: {
      'Turn the high frequencies up to match the lows': 'EQ cannot put the holes back into a bell-only view. Move the mic.',
      'Ask the player to play the low notes softer': 'The player’s dynamics are part of the music; the mic’s position and angle are yours to change.',
    },
  },
  {
    id: 'bcl.place.3',
    page: 'placement',
    prompt: 'Can the bass clarinet’s neck hold a clip for a close mic?',
    options: ['Yes — the neck is metal, so it can take a clamp', 'Yes, if the clamp is padded with foam', 'No — use only a mount made for the instrument'],
    correct: 'No — use only a mount made for the instrument',
    explain: 'Never improvise a mount on the neck, rods, pads, finish or tenons (the joints between sections). Use a clip confirmed for this instrument, with the player’s agreement — or a stand.',
    why: {
      'Yes — the neck is metal, so it can take a clamp': 'Metal is not the question: a clamp on the neck can bend it or move the mouthpiece.',
      'Yes, if the clamp is padded with foam': 'Padding does not make the neck a mount. Use a clip made for the instrument.',
    },
  },
  {
    id: 'bcl.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What must a bass clarinet mic, its stand and its cable stay clear of?',
    options: ['The music stand and the conductor’s line of sight', 'The peg and chair, the neck, the hands and the bell', 'The front of the bell, so the sound can project'],
    correct: 'The peg and chair, the neck, the hands and the bell',
    explain: 'Clearance comes first: the peg and its path, the chair and the feet, the neck at the lips, the hands and thumbs, and the bell as the player moves.',
    why: {
      'The music stand and the conductor’s line of sight': 'Sight lines matter too, but safety is about what moves or can be knocked.',
      'The front of the bell, so the sound can project': 'A mic can face the bell from a distance; the gear must stay clear of whatever moves.',
    },
  },
  {
    id: 'bcl.ctx.1',
    page: 'context',
    prompt: 'You are miking a bass clarinet in a loud band, with a wedge in front of the player. What is a good first step?',
    options: ['A farther mic, so the band blends with it', 'A closer, aimed mic, or a clip made for the instrument', 'Turn the channel up until it sits well above the band'],
    correct: 'A closer, aimed mic, or a clip made for the instrument',
    explain: 'On a loud stage, a closer mic with its rejection toward the wedge — or a confirmed clip — gives more bass clarinet relative to the stage. Re-test every register and the low extension at show level.',
    why: {
      'A farther mic, so the band blends with it': 'A farther mic hears more of the band and the monitor, and leaves less gain before feedback.',
      'Turn the channel up until it sits well above the band': 'More gain raises everything that mic hears and brings feedback closer.',
    },
  },
  superNull('bcl.ctx.2', 'context', 'wedge'),
  {
    id: 'bcl.ctx.studio',
    page: 'context',
    prompt: 'A bass clarinet overdub in a good room: is one well-placed mic usually enough?',
    options: ['No — it needs a bell mic and a keywork mic', 'Yes — one mic often captures the whole sound', 'No — it needs a second mic on the floor by the peg'],
    correct: 'Yes — one mic often captures the whole sound',
    explain: 'In a solo overdub, one well-placed mic often captures the whole sound of the bass clarinet. A second close mic for the bell is an option, not a rule, and you need to check how the two mics combine.',
    why: {
      'No — it needs a bell mic and a keywork mic': 'The way two close mics combine changes whenever either one moves. One good position is the simpler start.',
      'No — it needs a second mic on the floor by the peg': 'By the peg a mic hears floor thumps, not the bell-and-holes blend.',
    },
  },
  {
    id: 'bcl.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Why can a high-pass filter spoil a bass clarinet part?',
    options: ['Its lowest notes can sit below a routine cutoff', 'The filter adds hiss to the sound of the reed', 'The filter moves the bell’s radiation'],
    correct: 'Its lowest notes can sit below a routine cutoff',
    explain: 'A low E♭ model reaches down to about 69 Hz, and a low C model to about 58 Hz. Set any filter while the lowest note of the actual part plays.',
    why: {
      'The filter adds hiss to the sound of the reed': 'A filter removes low frequencies; it adds no hiss.',
      'The filter moves the bell’s radiation': 'Filters change the signal, not the instrument.',
    },
  },
  {
    id: 'bcl.two.1',
    page: 'twoMic',
    prompt: 'A bell mic and a keywork mic on one bass clarinet sound hollow together. Why?',
    options: ['The sound gets inverted on its way to the bell mic', 'Different arrival times make some frequencies cancel', 'Two close mics cancel all of the low register between them'],
    correct: 'Different arrival times make some frequencies cancel',
    explain: 'The two capsules are at different distances. When the two signals are summed, some frequencies arrive out of step and dip. Moving either capsule changes the result. Hear each mic alone, then both together in mono.',
    why: {
      'The sound gets inverted on its way to the bell mic': 'Distance delays a sound; it does not flip its polarity.',
      'Two close mics cancel all of the low register between them': 'Cancellation depends on the delay and the levels: some frequencies dip, others add.',
    },
  },
  polarityDelay('bcl.two.2'),
  matchedLevels('bcl.two.3'),
  {
    id: 'bcl.two.4',
    page: 'twoMic',
    prompt: 'In an ensemble recording with the main pair up, how do you use a bass clarinet spot?',
    options: ['Make it loud enough to hear each of the key clicks clearly', 'Bring it up only when the balance needs it; check it in mono', 'Leave the main pair out while it plays'],
    correct: 'Bring it up only when the balance needs it; check it in mono',
    explain: 'The main pair carries the ensemble; a spot supports it. Bring it in cautiously so the bass clarinet does not sound detached from the woodwinds, and check the mono sum.',
    why: {
      'Make it loud enough to hear each of the key clicks clearly': 'A loud spot pulls the instrument forward and exposes the mechanism.',
      'Leave the main pair out while it plays': 'The main pair gives the picture of the whole ensemble; the spot only supports it.',
    },
  },
  gainCheck('bcl.prac.gain', W),
  {
    id: 'bcl.prac.3',
    page: 'practice',
    prompt: 'What would justify a separate close mic for the bell?',
    options: ['It serves the goal and holds up in mono', 'The bell is too quiet for the stand mic', 'More channels give the mix more choices'],
    correct: 'It serves the goal and holds up in mono',
    explain: 'Add one only for a clear musical goal. Then hear each mic alone, and both together in mono. Moving either capsule changes the result; a polarity switch alone does not fix every cancellation.',
    why: {
      'The bell is too quiet for the stand mic': 'Level comes from gain and placement, not from another mic.',
      'More channels give the mix more choices': 'More channels add spill, more cables and the need to check how the mics combine. A second mic should make the sound better.',
    },
  },
  {
    id: 'bcl.mix.1',
    page: 'practice',
    prompt: 'A starting point reads “0.6–1.2 m in front, aimed at the middle”. The middle of what?',
    options: ['The bell’s mouth, where it opens upward', 'The bass clarinet itself', 'The player’s chest, behind the instrument'],
    correct: 'The bass clarinet itself',
    explain: 'Aimed at the middle of the instrument, from a little distance, the mic hears the holes and the bell blending. Aimed into the bell, it would miss much of the sound from the holes.',
    why: {
      'The bell’s mouth, where it opens upward': 'Aimed into the bell, the mic would miss much of the holes’ sound.',
      'The player’s chest, behind the instrument': 'The reference is the instrument, not the player.',
    },
  },
  nullOnPaper('bcl.mix.2', 'wedge'),
  removeDelay('bcl.mix.3'),
];

const symptoms: Symptom[] = [
  bellBoomSymptom('bcl.sym.bell', W),
  filterSymptom('bcl.sym.filter', W),
  keyNoiseSymptom('bcl.sym.keys', W),
  {
    id: 'bcl.sym.thump',
    observation: 'Floor thumps enter the channel',
    firstChecks: 'Is the peg, the stand or the stage carrying the knocks? Secure and isolate the stand; keep it and the cable off the peg’s path.',
    options: ['Cut the low frequencies hard until the thumps have stopped', 'Secure and isolate the stand; keep it off the peg’s path', 'Ask the player to take the peg off the floor'],
    correct: 'Secure and isolate the stand; keep it off the peg’s path',
    explain: 'The peg rests on the floor; knocks travel up a stand on the same floor. Isolate the stand, hold the mic in a shock mount, and move the stand off the peg’s path. Keep the low register the music needs.',
    why: {
      'Cut the low frequencies hard until the thumps have stopped': 'A filter that kills the thumps can kill the bass clarinet’s low notes too. First stop the knocks from reaching the mic.',
      'Ask the player to take the peg off the floor': 'The peg carries the instrument’s weight; the stand is yours to change.',
    },
  },
  clipThreatSymptom('bcl.sym.clip', W),
  feedbackSymptom('bcl.sym.feedback', W),
];

const orderTasks: OrderTask[] = [
  {
    id: 'bcl.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic bass clarinet setup in the order you would do them.',
    steps: [
      { text: 'Ask which model it is and what lowest note the part uses; hear soft, strong, low and high notes', early: 'Start with the instrument and the music.' },
      { text: 'Note where the bell, the keys, the peg and the chair are; watch the player move', early: 'Map the instrument before choosing a place.' },
      { text: 'Choose the mic and a stable stand (or a confirmed clip)', early: 'Choose once you know the model and the part.' },
      { text: 'With the player stopped, place the mic 0.6–1.2 m in front, aimed at the middle, off the peg’s path', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set input gain on the quietest AND strongest notes, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare a blend view and a bell-favoring view, at matched levels', early: 'Compare only once the level is set safely.' },
      { text: 'Check that the stand is still secure; play the lowest note through any filter', early: 'Do this at the end: check the stand again, then the lowest note.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain with headroom for the strongest notes, and make sure any filter keeps the lowest note.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'bcl.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Studio overdub, a bass clarinet to low C, a good quiet room. One channel, phantom power available.',
    setups: [
      { id: 'a', label: 'Small condenser 0.6–1.2 m in front, aimed at the middle of the instrument', ok: true, power: 'phantom', feedback: 'A suggested starting point that hears the whole instrument — then move in by ear.' },
      { id: 'b', label: 'Small condenser 25–55 cm in front and a little to the side, aimed at the lower body and bell', ok: true, power: 'phantom', feedback: 'A suggested starting point for the blend — check the lowest note and the keys.' },
      { id: 'c', label: 'A mic pointed straight down the bell’s throat from close above', ok: false, power: 'phantom', feedback: 'Aimed down the throat, the mic hears mostly the bell’s lowest notes and little from the holes.' },
      { id: 'd', label: 'The soprano clarinet’s 15–20 cm, a third of the way up from the bell', ok: false, power: 'phantom', feedback: 'That figure is for the soprano clarinet; it does not transfer to the bass.' },
      { id: 'e', label: 'A mic clamped to the curved neck', ok: false, power: 'phantom', feedback: 'The neck is never a mount — and the sound leaves lower down.' },
    ],
    reasons: [docReason('the middle of the instrument, or the lower body and bell'), clearReason('the peg, the chair, the neck, the hands and the bell'), POWER_REASON, { id: 'r.low', label: 'The lowest note (low C) is heard and kept through any filter', role: 'optional', feedback: 'A strong reason for this model.' }, BRAND_REASON('bass clarinet'), LOUD_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a mic that hears the bell AND the holes, clearance, the power the mic needs — and the low C kept through any filter.',
  },
  {
    id: 'bcl.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage: a seated bass clarinetist in a band, with a wedge in front. Phantom power available.',
    setups: [
      { id: 'a', label: 'A clip confirmed for this instrument on the bell’s rim, aimed between the bell and the keys', ok: true, power: 'phantom', feedback: 'A suggested starting point that moves with the instrument — re-test every register.' },
      { id: 'b', label: 'A cardioid on a weighted stand close in front, its rear toward the wedge', ok: true, power: 'phantom', feedback: 'A suggested starting point with its rejection aimed at the wedge — check the peg and the floor.' },
      { id: 'c', label: 'An omni a meter away, for a natural blend', ok: false, power: 'phantom', feedback: 'On a loud stage an omni a meter away hears the band and the wedge more than the instrument.' },
      { id: 'd', label: 'A mic on the floor beside the peg, aimed up at the bell', ok: false, power: 'phantom', feedback: 'By the peg it hears floor thumps, and the mic sits in the peg’s path.' },
      { id: 'e', label: 'A mic aimed straight into the bell, turned up until it is louder than the band', ok: false, power: 'phantom', feedback: 'A bell-only view loses the holes. Turning it up lets in more stage sound and brings feedback closer.' },
    ],
    reasons: [docReason('the lowest keys or the middle of the instrument'), clearReason('the peg, the neck and the hands'), POWER_REASON, { id: 'r.move', label: 'A mic on the instrument holds its distance as the player moves', role: 'optional', feedback: 'A fair reason to use a clip in a live show.' }, BRAND_REASON('bass clarinet'), { id: 'r.loudest', label: 'Turn it up until the bass clarinet is louder than the band', role: 'wrong', feedback: 'More gain also turns up the stage sound in that mic, and brings feedback closer.' }],
    explain: 'Two setups pass. What counts is the reasoning: a confirmed clip or a stand mic aimed from close up, clearance from the peg and the hands, the power the mic needs — and every register re-tested at show level.',
  },
];

const predictions: WindLesson['predictions'] = {
  sound: { prompt: 'Before you step through: where does most of the sound of a middle note leave the bass clarinet?', options: ['The bell only', 'The holes and the bell together', 'The neck'], after: 'Now go EVENT by EVENT (or PLAY ONCE), then try the notes on the next step.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move from the blend view toward the bell. What changes?', options: ['More low-note weight', 'More key detail', 'Nothing'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge is on the floor in front. Where does a supercardioid aimed back at the instrument reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What holds the bass clarinet up when the player is seated?',
    options: ['A seat strap under the bell', 'A floor peg under the bow', 'The player’s knees alone'],
    correct: 'A floor peg under the bow',
    explain: 'A metal peg from the bow to the floor carries the weight; the instrument stands between the knees.',
    why: {
      'A seat strap under the bell': 'A seat strap is what usually holds up a bassoon.',
      'The player’s knees alone': 'The knees steady it; the peg carries it.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'Which way does a bass clarinet’s bell point?',
    options: ['Up and forward, at the bottom of the bow', 'Straight down at the floor, beside the peg', 'Back toward the player’s chest'],
    correct: 'Up and forward, at the bottom of the bow',
    explain: 'The tube turns at the bottom bow and the metal bell rises up and forward, in front of the player’s knees.',
    why: {
      'Straight down at the floor, beside the peg': 'That is roughly how a soprano clarinet’s bell points. The bass clarinet’s bell turns up.',
      'Back toward the player’s chest': 'The bell turns up and away from the player.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'Where does a bass clarinet’s sound leave?',
    options: ['Only the upturned bell at the bottom', 'A blend of the bell and the open holes', 'Only the open tone holes on the lower joint'],
    correct: 'A blend of the bell and the open holes',
    explain: 'Like a saxophone, it radiates from the bell and the holes together, and the balance changes with the note.',
    why: {
      'Only the upturned bell at the bottom': 'The open holes carry much of each note.',
      'Only the open tone holes on the lower joint': 'The bell carries the lowest notes and adds to many others.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Why check the lowest note before setting a high-pass filter?',
    options: ['The part may reach about 58–69 Hz', 'The filter will only cut the highs', 'The lowest note makes the most key noise'],
    correct: 'The part may reach about 58–69 Hz',
    explain: 'A low E♭ model reaches down to about 69 Hz, and a low C model to about 58 Hz. Both are below many routine filter settings.',
    why: {
      'The filter will only cut the highs': 'A high-pass filter cuts the lows, where the bass clarinet often plays.',
      'The lowest note makes the most key noise': 'Key noise is not the reason; the note itself is.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'What must a stand and its cable stay clear of around a bass clarinetist?',
    options: ['The music stand, so the whole part stays readable', 'The peg and chair, the neck, the hands, the bell', 'The audience’s view of the instrument'],
    correct: 'The peg and chair, the neck, the hands, the bell',
    explain: 'Clearance comes first: the peg and its path, the chair and the feet, the neck at the lips, the hands and the bell.',
    why: {
      'The music stand, so the whole part stays readable': 'Sight lines matter, but safety is about what moves or can be knocked.',
      'The audience’s view of the instrument': 'The view matters less than the peg, the hands and the bell.',
    },
  },
  hearingDiag('q.6', W),
];

const floorY = LAYOUTS.eflat.body.floorY;
const wedges: Wedge[] = [
  { id: 'wedge', label: 'the player’s floor wedge, in front, facing back at them', short: 'WEDGE', p: { x: 0, y: floorY, z: 1550 }, lift: 150, faces: { x: 0, y: 0, z: -1 }, note: 'On the floor in front, facing back at the player — below and behind a mic aimed back at the instrument.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
  { id: 'side', label: 'another player’s wedge, off to the left', short: 'SIDE WEDGE', p: { x: 850, y: floorY, z: 950 }, lift: 150, faces: { x: 0.2, y: 0, z: -0.98 }, note: 'Off to one side, facing another player: well off the mic’s axis.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
];

const copy: Partial<LessonCopy> = {
  variantKey: 'MODEL',
  variantShort: { eflat: 'low E♭ model', lowc: 'low C model' },
  sceneSubject: { eflat: 'a bass clarinet to low E♭, held by a seated player', lowc: 'a bass clarinet extended to low C, held by a seated player' },
  viewTag: { side: 'FRONT · FROM THE AUDIENCE', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'to player’s left', minus: 'to player’s right', label: 'ACROSS', blurb: 'Toward the player’s left or right.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The instrument reaches from the lips to near the floor.' },
    z: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: 'Toward the audience or toward the player.' },
  },
  instrument: {
    figureBadge: 'A bass clarinet, keys toward you · every part named',
    figureLabel: 'A bass clarinet seen from the side.',
    partsBadge: 'A bass clarinetist from the audience · tap a part to name it',
    partsLooking: { side: 'Front view · from the audience', top: 'Top view · from above' },
    partsIdle: 'The reed on the curved neck starts the sound; the long air column rings; the open holes and the upturned bell let it out together — the next step shows how. Switch MODEL to compare a low E♭ and a low C instrument.',
    variantNotes: { lowc: 'LOW C: a longer lower joint and a deeper bow, three more semitones down to about 58 Hz — the instrument sits lower and leans a little more; check the lowest note through any filter.' },
  },
  placement: {
    workedZone: { eflat: 'bcl.front', lowc: 'bcl.front' },
    workedLine: 'This starting point also reads how far the mic is from {line}.',
    workedAim: 'Aim it at the middle of the instrument, so the holes and the bell are heard together. The lab accepts your aim while the mic points within about {tol}° of the middle.',
    workedClear: 'Keep the mic clear of every part: the peg and its path, the chair and the feet, the neck, the hands and the bell. Clearance comes first, before any suggested distance, and the player stops before a real mic moves.',
    blocked: {},
    reveal: 'Moving toward the bell tends to bring more low-note weight; toward the keys, more articulation and clicks. The blend view brings some of both. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      sdcCard: 'Ideas to try: begin 0.6–1.2 m in front, aimed at the middle. Then try the blend view and the bell view. Make one change at a time, and hear low, middle and high phrases each time.',
      wwMini: 'Ideas to try with a miniature: keep its clip on the bell’s rim; change only the capsule’s angle between the bell and the keys while the player plays the whole part.',
    },
    note: 'Clearance comes first: stop the player before moving a real mic. A stand, clip or cable anywhere the peg, the hands or the bell can reach is in the wrong place, whatever the distance readout says.',
    availableLead: 'Starting points for this mic',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the part it names — the middle of the instrument, the span from the lower body to the bell, the bell, the lowest keys. They are starting points and comparisons, not rules.',
      separate: 'Distance, height and the side angle are separate variables: change one at a time, and play the lowest note of the part, the middle and the top each time. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm.',
      clearance: 'Clearance comes first. Stop the player before moving a mic; keep the mic, stand, clip and cable clear of the peg and its path, the chair, the neck, the hands and the bell. The lab stops the mic and names what it would touch.',
      tendencies: 'A mic farther away tends to blend the bell and the holes. Closer to the bell, it hears more low-note weight; closer to the keys, more articulation and clicks. A directional mic up close also lifts the lows. These are tendencies, and instruments vary.',
    },
  },
  context: {
    variant: 'eflat',
    zone: 'bcl.blend',
    typeId: 'sdcCard',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
    ],
    micNoun: 'A small condenser',
    shield: ['ww.lower', 'ww.lower.1', 'ww.lower.2', 'ww.bow', 'ww.bell', 'ww.upper'],
    azMax: 60,
    elMax: 60,
    aimBlurb: 'Turn the mic’s front up to 60° either way — the instrument stays in front of the mic, a little off its axis.',
    plan: { u0: -1700, u1: 1200, v0: -500, v1: 1850 },
    side: { u0: -1700, u1: 1200, v0: -400, v1: 1300 },
    target: 'wedge',
    frontIds: [],
    targetWord: 'wedge',
    looking: 'Top view · mic in front of the bass clarinet',
    prompt: 'The player’s wedge stays where they need it. Turn the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still points at the instrument.',
    activityDone: 'done — your aim or pattern put the wedge in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies — the bass clarinet’s range. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic is in front of the player and aimed back at the instrument, its rear faces the audience side. The wedge, down on the floor, sits below that line, so tilting the mic matters as much as turning it.',
    shieldNote: 'The player’s body and the instrument can reflect stage sound into a mic aimed at them — the free-field pattern (measured with nothing nearby) cannot show that. Listen with the monitors on.',
    studioId: 'bcl.ctx.studio',
    studioPrompt: 'You are recording a bass clarinet overdub in a good room. What is the mic’s job?',
    studioNote: 'In the studio, one well-placed mic often captures the bass clarinet as a whole; compare the blend and the bell views. You can try many placements, stopping the player before each move. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules.',
      points: [
        { title: 'PERSPECTIVE', text: 'Studio: a solo may want the whole instrument and some room. Live: a bass clarinet among drums and amps needs a closer view or a confirmed clip.' },
        { title: 'SPILL AND FEEDBACK', text: 'Studio: the room and its low resonances. Live: monitors, the PA and the band — and a pattern often rejects least in the lows. No single step prevents feedback.' },
        { title: 'THE FLOOR', text: 'The peg rests on the floor: isolate the stand and keep cables out of the peg’s path, or thumps reach the mic.' },
        { title: 'IN A SECTION', text: 'With a main pair up, a bass clarinet mic is a spot: bring it up only when the balance needs it, and check it in mono.' },
      ],
      body: 'With a wedge in front of the player, you can aim the pattern’s rejection at the wedge by tilting the mic as well as turning it. Some stage sound in the mic is normal; the question is how much the music can take.',
      warn: 'No mic position alone prevents feedback: the pattern, the other open mics, the monitors, the system level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'eflat',
    A: { typeId: 'sdcCard', pattern: 'cardioid', zone: 'bcl.blend' },
    B: { typeId: 'sdcCard', pattern: 'omni', zone: 'bcl.front' },
    learn: [
      'Add a second mic only when you have a reason for it. One well-placed mic often captures the whole instrument, and the balance between a bell mic and a keywork mic changes from note to note.',
      'When you add a second mic, hear each mic alone, then the pair in MONO at the intended levels. Moving either capsule changes the interaction; check both polarity states only after moving or rebalancing.',
    ],
    warn: 'This simplified graph treats the bass clarinet as one point and both mics as hearing the same sound. Real mics hear different mixes of bell, holes and room, so read the notch POSITIONS and treat their depths as a rough guide. Judge by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'bcl.prac.gain',
    second: 'bcl.prac.3',
    mixed: ['bcl.mix.1', 'bcl.mix.2', 'bcl.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: what a starting point is aimed at, a pattern’s null, and polarity versus delay.',
  },
  terms: {
    instrument: 'the bass clarinet',
    aimRef: 'the part it is measured from',
    startIntro: 'This lesson is about putting a microphone on a bass clarinet. First the instrument itself: which model it is, how the reed and the long air column make its sound, why the bell and the holes blend, and where the player sits. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
    startNew: 'Good — NEXT takes you through the bass clarinet first. You can change this choice here at any time.',
    refTitle: 'MEASURED FROM',
    otherRef: 'The same number measured from another part — the bell, the reed, the peg — would put the mic somewhere else.',
    noAim: 'This starting point gives no aim, so the mic simply faces the instrument. Distance, height and angle are still separate things to try.',
    clipMount: 'Mount: a clip confirmed for this bass clarinet, on the bell’s rim — never the neck — with the player’s agreement',
    standMount: 'Mount: a stable, isolated stand clear of the peg’s path, the chair, the hands and the bell',
    inPath: 'instrument in path',
    facing: 'facing the instrument',
    observation: 'Use this sheet with a real bass clarinet. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};

export const A08B_LESSON: WindLesson = {
  id: 'A08b',
  labId: 'winds',
  title: 'Bass Clarinet',
  subtitle: 'Bell and holes together: in front, a blend of body and bell, closer to the bell to compare, or a clip',
  noun: { one: 'bass clarinet', many: 'bass clarinets' },
  model: BASS_CLARINET_MODEL,
  micTypeIds: ['sdcCard', 'wwMini'],
  zones: BASS_CLARINET_ZONES,
  // The low-C instrument's TWO MICS (review 2026-10-07, CORRECTIONS_LOG
  // RV34-09): the two-mic page's pair is written for the E-flat instrument;
  // the same pair on the low-C one is its own blend zone and the front mic.
  setupPairs: [{ label: 'In front, a little to the side, aimed at the lower body and bell + in front, aimed at the middle', A: { zone: 'bcl.blend.c', typeId: 'sdcCard', pattern: 'cardioid' }, B: { zone: 'bcl.front', typeId: 'sdcCard', pattern: 'omni' }, variants: ['lowc'], line: 'The whole instrument — the open holes and the bell blending — with some of the room. Two mics give more to blend — check the pair together in mono.' }],
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The clarinet an octave down: a single reed on a curved metal neck, a long cylindrical body with keys and covered holes, a metal bow at the bottom and an upturned bell. Some models stop at low E♭, others extend to low C.', src: 'Y-YCL622' },
    { title: 'WHERE YOU MEET IT', text: 'Orchestras and wind bands, film and studio work, jazz and contemporary music. This lesson covers one bass clarinet: a studio overdub, a loud stage and a spot in an ensemble.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Dark bass lines, low color under the woodwinds, and agile solos high up. Ask what the music needs — and which lowest note the part uses.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'About 1.35 m of tube to low E♭ (lowest note about 69 Hz), more for a low C model (about 58 Hz) — drawn here at about that size, on its peg between the knees of a seated player. Its exact dimensions vary by maker.', src: 'Y-YCL622' },
  ],
  sound: {
    stages: [
      { title: 'Breath on the reed', text: 'The player blows into the mouthpiece; the breath pushes the reed toward it, narrowing the gap the air comes through.' },
      { title: 'The reed opens and closes', text: 'The reed swings shut and springs open, letting in puffs of air, in step with the long air column inside the instrument.' },
      { title: 'The long air column rings', text: 'A pressure wave runs down the neck and the body, reflects at the first open hole and comes back: a standing wave, strongest at the reed end.' },
      { title: 'Sound leaves — bell and holes', text: 'Sound leaves from the first open holes and from the upturned bell together — a blend whose balance changes with the note and the player’s angle.' },
    ],
    attack: 'The start of a note: the tongue releases the reed, with a little of the reed’s edgy sound. You hear it most near the mouthpiece, and the keys’ clicks most near the body.',
    body: 'The sustained tone: the long air column rings, and its sound leaves from the open holes and the bell together. A little distance blends them with the room. These are tendencies, and instruments vary.',
    head: { diameterMm: 0, rods: 0, label: 'the air column', strikeSrc: 'DPA-CL' },
  },
  setting: {
    items: [
      { id: 'self', label: 'the bass clarinet and its player', short: 'BASS CLARINET', note: 'The player sits with the instrument between the knees on its peg, the neck at the lips and the bell turned up in front. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'bass_clarinet/GEOMETRY_PROPOSAL.md (drawing defaults)' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'peg', label: 'the floor peg and the chair', short: 'PEG · CHAIR', note: 'The peg carries the instrument’s weight on the floor. Keep stand bases and cables clear of the peg — a knock on it reaches the mic as a thump.', prov: { kind: 'illustrative', reason: 'a 120 mm keep-out around the peg’s foot (drawing default)' }, tag: 'KEEP CLEAR', scene: 'kit', planIds: ['self'] },
      { id: 'hands', label: 'the neck, the hands and the bell', short: 'NECK · HANDS', note: 'The curved neck at the lips is never a mount; the hands and thumbs work the keys; the bell moves with the player. Keep every mic, stand and cable away from them. The one exception is a miniature on a clip made for this instrument’s bell, used with the player’s agreement.', prov: { kind: 'illustrative', reason: 'the proposal’s keep-outs' }, tag: 'KEEP CLEAR', scene: 'kit', planIds: ['self'] },
      { id: 'stand', label: 'the music stand', short: 'MUSIC STAND', note: 'In front of the player. They must see the music and the conductor.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SIGHT LINE', scene: 'kit', planIds: ['stand.bcl'] },
      { id: 'clarinets', label: 'the clarinets beside it', short: 'CLARINETS', note: 'The bass clarinet usually sits at the end of the clarinets; a close mic hears them too.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL', scene: 'kit', planIds: ['cl1', 'cl2'] },
      { id: 'front', label: 'the flutes and piccolo in front', short: 'FLUTES', note: 'They sit in the front row, behind a mic that is aimed back at the bass clarinet, so a cardioid hears less of them.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL', scene: 'kit', planIds: ['picc', 'fl1', 'fl2'] },
      { id: 'wedge', label: 'the player’s wedge (monitor)', short: 'WEDGE', note: 'On a stage, a floor monitor in front, facing back at the player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'another player’s wedge', short: 'SIDE WEDGE', note: 'Off to one side, facing another player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Live, the audience already hears the acoustic instrument; the PA adds what the room needs.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage', planIds: ['audience', 'pa'] },
      { id: 'main', label: 'a main pair for the ensemble', short: 'MAIN PAIR', note: 'In an ensemble recording, a main pair hears the whole group; a bass clarinet mic is a spot that supports it.', prov: { kind: 'illustrative', reason: 'a generic main pair' }, tag: 'MAIN PAIR', scene: 'studio' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'No wedges on the floor — but the room’s low resonances and the floor carry the bass clarinet’s lows.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors on the floor feed the players, the PA faces the audience, and a band can be loud. A closer, aimed mic or a clip confirmed for this instrument helps. A mic’s pattern often rejects the lows least, and the floor carries thumps.',
    studio: 'STUDIO: no wedges, a room that may sound good, and time to try many placements. Stop the player before each move. One well-placed mic often gives a clear, complete bass clarinet sound; in an ensemble, a main pair may carry it already.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic bass clarinet setup for a studio overdub and for a loud stage, describe an alternative position, and explain what would justify a second mic. With a real bass clarinet and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'model', label: 'Model', kind: 'choice', choices: ['to low E♭', 'to low C'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser, cardioid', 'small condenser, omni', 'miniature on a clip', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, and the part you measured from', kind: 'text' },
      { id: 'notes', label: 'What you heard: lowest note, middle, top, keys, floor', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The player’s height above the floor and the instrument’s lean between the knees — drawing defaults — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'Every bass clarinet dimension is a drawing default (1350 mm of tube incl. the neck, bell Ø 110, the peg); the low C model’s extra 250 mm is three semitones of tube (derived); the holes sit where the semitone rule puts them (a simplified picture).', dims: [] },
    { text: 'The hands, arms, head, the peg’s foot and the bell’s movement — illustrative keep-outs (a 20 mm margin around the instrument).', dims: [] },
    { text: 'The blend view’s 25–55 cm, the bell view’s 15–35 cm and the clip’s 6–24 cm — drawing defaults: we found no published bass-clarinet number for them.', dims: [] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every instrument, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one player in a typical hold, tone holes placed by the semitone rule (each hole one semitone above the last), the air column as an ideal tube, mic patterns and the two-mic comb filter as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped, and only with their agreement.',
  copy,
  wind: windExtra(SPEC, {
    soundSubject: 'A bass clarinet standing up, keys toward you, its air column drawn open',
    breath: 'Breath and the reed are heard close to the mouthpiece, high on the instrument; a mic that faces the body of the instrument hears little wind.',
    keys: 'Long keys, thumb keys and pads closing: loud within a few centimeters of the keywork — back off, or change the angle.',
    directivity: 'For the other woodwinds in this lab, the sound pattern around the player is drawn from a measurement; for the bass clarinet it is not. The bass clarinet is larger and has an upturned bell, so its pattern is expected to differ from the soprano clarinet’s. Test positions by ear.',
    noteDefault: 9,
  }),
};
