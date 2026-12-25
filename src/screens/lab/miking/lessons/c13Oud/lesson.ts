/**
 * C13 OUD — the lesson's pages as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Oud-Miking-Technique.txt) with the research
 * fixes C13-01 … applied (CORRECTIONS_LOG.md): the starting points are the
 * oud's own (no longer the veena's copied trials), the far view has no
 * invented number, the hearing line is added. Starting-points voice; FULLY
 * SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupTask, Symptom } from '../../engine/model/types.ts';
import { ACCURACY, brandReason, clearReason, contextChecks, DOC_REASON, hearingCheck, hearingDiag, LOUD_REASON, micChecks, POWER_REASON, practiceChecks, setupOrder, sharedSymptoms, STRINGS_PREDICT, twoMicChecks } from '../shared/guitars/stringsContent.ts';
import { C13_MODEL, C13_WEDGES, C13_ZONES } from './geometry.ts';
import { C13_COPY, OUD_N } from './copy.ts';
import { OUD } from '../shared/lutes/luteSpec.ts';

const P = 'oud';
const CLEAR = 'the risha’s arc, the left hand, the pegbox and the player’s view';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the oud',
    goal: 'Get to know the oud — a short-necked, fretless lute with a deep rounded bowl: what it is, where you meet it, what it does in the music, and its parts, before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The risha plucks paired strings. The strings drive the bridge, and the bridge drives the thin face. The face makes most of the sound, with help from the bowl’s air moving through three rosettes. With no frets, the left hand’s slides are part of the sound too.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a risha stroke becomes sound — the string, the bridge, the face and the air in the bowl — and where the sound leaves the oud.',
    credit: { scenarios: [`${P}.snd.1`, `${P}.snd.2`, `${P}.snd.3`], interactive: 'soundPath', note: 'Step through the pluck to the end (or play it once), and answer the three checks.' },
    takeaway: 'The face, driven through the bridge, does most of the work; the bowl’s air breathes through the rosettes. The risha’s click starts each note; the bloom follows.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know the space around an oud player: the risha’s arc, the left hand, the swinging pegbox and their voice. Know the other signal path (a pickup), what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: [`${P}.set.1`, `${P}.set.2`, `${P}.set.3`], note: 'Answer the three checks.' },
    takeaway: 'The space around the oud is the player’s. A clip-on vibration pickup is a separate path, not a mic. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the oud by its properties — pattern, power, response, headroom and mount — not by its brand, and not by capsule size alone.',
    credit: { scenarios: [`${P}.mic.1`, `${P}.mic.3`, `${P}.mic.4`, `${P}.rec.1`], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A small condenser is a practical place to start for a focused sound, and a dynamic is a fair choice on stage. These are options, not a ranking. Choose by response, pattern, headroom and mount.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin: the upper face, between the main rose and the neck. Measure from the part the starting point names, and stay clear of the player. Then move the mic and see what changes.',
    credit: { scenarios: [`${P}.place.1`, `${P}.place.2`, `${P}.place.3`, `${P}.rec.2`], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, measured from a named point. Distance, position and angle are separate things to try; listen to whole phrases, quiet and loud.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the floor wedge — and know what a pattern cannot do, and when a pickup is worth using.',
    credit: { scenarios: [`${P}.ctx.1`, `${P}.ctx.2`, `${P}.ctx.studio`, `${P}.rec.3`], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Check the mic’s actual pattern, and aim its rejection at the monitor. On loud stages, some players use mics and others use pickups, so test the level the room needs. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why two mics on one oud can thin out the attack and the warmth when they are mixed, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: [`${P}.two.1`, `${P}.two.2`, `${P}.two.3`, `${P}.two.4`], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The oud’s sound reaches the two mics at different times, so mixing them makes a comb: some frequencies add and some cancel. Flipping polarity turns the signal upside down; it does not remove a delay. Judge the pair in mono at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — aim, distance, the room, the signal paths, gain, levels and polarity — before reaching for EQ.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one oud mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second path.',
    credit: { scenarios: [`${P}.prac.order`, `${P}.prac.gain`, `${P}.prac.setup1`, `${P}.prac.setup2`, `${P}.prac.3`, `${P}.mix.1`, `${P}.mix.2`, `${P}.mix.3`], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real oud.' },
    takeaway: 'To pass, keep safe clearance from the player, check power and level correctly, label any pickup honestly, give a reason for the mic’s pattern, and explain polarity versus delay correctly. Choosing by brand or by capsule size does not pass.',
  },
};

const scenarios: MikingScenario[] = [
  {
    id: `${P}.snd.1`,
    page: 'sound',
    prompt: 'Where does most of an oud’s sound leave from?',
    options: ['The face and the rosettes, driven through the bridge', 'The paired strings themselves, straight out into the room', 'The bent-back pegbox, which rings along with the strings'],
    correct: 'The face and the rosettes, driven through the bridge',
    explain: 'The strings move little air. They rock the bridge, the bridge drives the thin face, and the face and the bowl’s air breathing through the rosettes radiate most of the sound.',
    why: {
      'The paired strings themselves, straight out into the room': 'Strings are too thin to move much air on their own. They drive the bridge and the face.',
      'The bent-back pegbox, which rings along with the strings': 'The pegbox holds the strings; it makes little sound of its own.',
    },
  },
  {
    id: `${P}.snd.2`,
    page: 'sound',
    prompt: 'An open course is plucked exactly at its middle. Which of its shapes can that pluck set moving?',
    options: ['All of them equally, because the whole string moves', 'Only the even ones; the odd shapes stay silent', 'Only the odd ones; the even shapes stay silent'],
    correct: 'Only the odd ones; the even shapes stay silent',
    explain: 'The more a shape moves at the spot where the risha plucks, the more the pluck drives it. Each even shape has a still point at the exact middle, so a pluck there does not set it moving.',
    why: {
      'All of them equally, because the whole string moves': 'The risha touches one spot. It drives each shape only as much as that shape moves there.',
      'Only the even ones; the odd shapes stay silent': 'The reverse: the even shapes have a still point at the middle.',
    },
  },
  {
    id: `${P}.snd.3`,
    page: 'sound',
    prompt: 'What does the oud’s deep, rounded bowl do for its sound?',
    options: ['It radiates most of the sound out toward the audience', 'It closes in the air that breathes out through the rosettes', 'It sets the pitch of each open string as it is tuned'],
    correct: 'It closes in the air that breathes out through the rosettes',
    explain: 'The bowl encloses the air that the face pumps in and out through the rosettes — a big part of the warm, low bloom. The face does most of the radiating; the strings’ tension and length set the pitch.',
    why: {
      'It radiates most of the sound out toward the audience': 'The bowl is stiff and rests against the player; the thin face does most of the radiating.',
      'It sets the pitch of each open string as it is tuned': 'Pitch comes from each string’s length, tension and weight. The pegs tune the string; the bowl does not.',
    },
  },
  hearingCheck(P, OUD_N),
  {
    id: `${P}.set.2`,
    page: 'setting',
    prompt: 'A player clips a small capsule to the oud and calls it “my mic”. What do you check first?',
    options: ['Nothing: anything the player calls a mic is a mic for this lesson', 'Whether it hears the air or senses vibration, and how it is powered', 'Whether it is louder than a stand mic, so it can replace that mic'],
    correct: 'Whether it hears the air or senses vibration, and how it is powered',
    explain: 'Some clip-on devices are vibration pickups: they sense the instrument’s vibration, not the air, so they sound different from a mic. Label the path for what it is, and follow its own manual for power.',
    why: {
      'Nothing: anything the player calls a mic is a mic for this lesson': 'Players often say “mic” for a pickup. The maker’s description decides what the path is.',
      'Whether it is louder than a stand mic, so it can replace that mic': 'Level is not the question. A pickup is a different path, with its own tone and timing.',
    },
  },
  {
    id: `${P}.set.3`,
    page: 'setting',
    prompt: 'Before you place a stand mic for a seated oud player, what do you need from them?',
    options: ['The make of the oud, so you can look up its single correct spot', 'Their whole motion: the risha arc, the slides, the pegbox swing', 'Nothing yet: a starting point already says where the mic goes'],
    correct: 'Their whole motion: the risha arc, the slides, the pegbox swing',
    explain: 'A starting point is valid only where the player cannot hit the mic. Watch the whole phrase — risha strokes, tremolo, the left hand’s slides and how the pegbox moves.',
    why: {
      'The make of the oud, so you can look up its single correct spot': 'The make does not decide where the mic goes. That depends on how the player moves and the sound you want.',
      'Nothing yet: a starting point already says where the mic goes': 'A starting point says where to begin. Use it only where the mic stays clear of the player.',
    },
  },
  {
    id: `${P}.rec.1`,
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic close to the main rosette hears more of which part of the sound?',
    options: ['The left hand’s slides, out at the end of the neck', 'The bowl’s air, breathing in and out through the rose', 'The pegs turning, up at the far end of the pegbox'],
    correct: 'The bowl’s air, breathing in and out through the rose',
    explain: 'The air inside the bowl moves through the rosettes — a big part of the bloom. Close to the main rose, a mic hears more of it, and some notes can bloom or hum.',
    why: {
      'The left hand’s slides, out at the end of the neck': 'A mic aimed toward the neck hears more of those. At the rose, a mic hears more of the bowl’s air.',
      'The pegs turning, up at the far end of the pegbox': 'The pegbox is far from the rose and makes little sound of its own.',
    },
  },
  {
    id: `${P}.mic.1`,
    page: 'microphone',
    prompt: 'Which choice is a good way to pick a mic for the oud?',
    options: ['By its capsule size: a larger one captures more of the body', 'By the brand most oud players are said to prefer for this', 'By its response, pattern, headroom and how it is held'],
    correct: 'By its response, pattern, headroom and how it is held',
    explain: 'A small condenser is a practical place to start for a focused sound. A large condenser, an omni in a quiet room and a dynamic on a stage are other options, not a ranking. Read the response and pattern, check headroom, and listen.',
    why: {
      'By its capsule size: a larger one captures more of the body': 'Capsule size alone does not decide the tone. The complete response and pattern do — check and listen.',
      'By the brand most oud players are said to prefer for this': 'A brand is not a property. Choose by response, pattern, power and mount.',
    },
  },
  {
    id: `${P}.mic.3`,
    page: 'microphone',
    prompt: 'The only spare input has no phantom power. Which of this module’s mics can you use?',
    options: ['The small condenser, if its cable run is kept short', 'The instrument dynamic: it needs no power at all', 'Either one, as long as the gain is turned up high'],
    correct: 'The instrument dynamic: it needs no power at all',
    explain: 'Dynamic mics need no power. The small condenser needs phantom power, whatever its cable or the gain setting.',
    why: {
      'The small condenser, if its cable run is kept short': 'Cable length does not power a condenser. Only the dynamic works without phantom.',
      'Either one, as long as the gain is turned up high': 'Gain cannot power a condenser. It needs phantom power to work at all.',
    },
  },
  ...micChecks(P, OUD_N).filter((s) => s.id === `${P}.mic.4`),
  {
    id: `${P}.place.1`,
    page: 'placement',
    prompt: 'A starting point says 30–45 cm out from the upper face. Your readout says 38 cm out from the main rose. Is your mic at that starting point?',
    options: ['Yes: 38 cm falls inside the 30 to 45 cm range', 'Yes, as long as the mic is pointed straight at the oud’s face', 'Not necessarily: the range is read from the upper face'],
    correct: 'Not necessarily: the range is read from the upper face',
    explain: 'A distance means something only with its reference point. The upper face and the main rose are different places, so the same number puts the mic somewhere else.',
    why: {
      'Yes: 38 cm falls inside the 30 to 45 cm range': 'Same number, different point. The range is measured from the upper face.',
      'Yes, as long as the mic is pointed straight at the oud’s face': 'Aim is a separate check. The distance is read from the part the starting point names.',
    },
  },
  {
    id: `${P}.place.2`,
    page: 'placement',
    prompt: 'You turn the mic from the upper face toward the neck. What tends to change?',
    options: ['More of the bowl’s bloom and the warm low notes', 'Only the level; the tone stays the same as before', 'More slides and finger noise, and less of the body'],
    correct: 'More slides and finger noise, and less of the body',
    explain: 'Toward the neck, a mic hears more of the left hand — slides, fingers — and less of the face and the bowl’s air. A little can be musical; too much takes over.',
    why: {
      'More of the bowl’s bloom and the warm low notes': 'That happens when you turn toward the rose. Turning toward the neck adds string and finger detail.',
      'Only the level; the tone stays the same as before': 'Turning toward a different part of the oud changes the balance, not only the level.',
    },
  },
  {
    id: `${P}.place.3`,
    page: 'placement',
    prompt: 'Why is no distance given for a room mic placed farther back?',
    options: ['The oud is too quiet to be miked from farther away', 'Distance and the room change the sound: try it by ear in a good room', 'A far mic sounds much the same wherever in the room it is placed'],
    correct: 'Distance and the room change the sound: try it by ear in a good room',
    explain: 'The suggested starting points for the oud are all close to it. Farther back is worth trying where the room is pleasing and quiet: move back from the first starting point and listen for the oud and the room together.',
    why: {
      'The oud is too quiet to be miked from farther away': 'It can be miked from farther back, in a quiet, pleasing room; that distance is found by ear.',
      'A far mic sounds much the same wherever in the room it is placed': 'Distance and the room change the sound a lot; that is why it is tried by ear.',
    },
  },
  {
    id: `${P}.rec.2`,
    page: 'placement',
    prompt: 'FROM EARLIER · What must a stand mic and its boom stay out of, around a seated oud player?',
    options: ['The front of the oud, so that the audience can see it clearly', 'The floor by the chair, where the vocal mic stand is', 'The risha’s arc, the left hand, the pegbox and their view'],
    correct: 'The risha’s arc, the left hand, the pegbox and their view',
    explain: 'Clearance comes first: the risha hand over the face, the left hand along the neck, the pegbox that swings as the player moves, and the player’s view. Stop the player before you move anything.',
    why: {
      'The front of the oud, so that the audience can see it clearly': 'In front of the oud is usually where the mic goes. The space to protect is the player’s.',
      'The floor by the chair, where the vocal mic stand is': 'Stands need floor space, but first keep the mic and its boom clear of the player’s hands, the pegbox and the player’s view.',
    },
  },
  ...contextChecks(P, OUD_N),
  {
    id: `${P}.ctx.studio`,
    page: 'context',
    prompt: 'You are in a quiet studio with a pleasing room. What is a fair next step after starting at the upper face?',
    options: ['Move in to 5 cm from the rose for the most detail possible', 'Try farther back and compare: the room may add to the oud', 'Add three more mics at once and choose later in the mix'],
    correct: 'Try farther back and compare: the room may add to the oud',
    explain: 'In a quiet, pleasing room, a farther position blends the oud with the room. Compare at matched levels, one change at a time. Check the quiet notes, and the balance between the oud’s direct sound and the room.',
    why: {
      'Move in to 5 cm from the rose for the most detail possible': 'That close, the rose tends to boom and the tone changes with every move. Detail is not the only aim.',
      'Add three more mics at once and choose later in the mix': 'Several changes at once hide what each one does. Add a mic only for a clear purpose.',
    },
  },
  {
    id: `${P}.rec.3`,
    page: 'context',
    prompt: 'FROM EARLIER · Live, you move the mic close to the main rose for more level. What can come with it?',
    options: ['A thinner sound with less of the oud’s low end in it', 'More bloom and boom on some notes, from the bowl’s air', 'A drier attack, because the rose has no strings over it'],
    correct: 'More bloom and boom on some notes, from the bowl’s air',
    explain: 'The rose is where the bowl’s air breathes. Close to it, some notes bloom or hum — and a directional mic adds proximity bass on top. If a note booms, angle the mic off the rose.',
    why: {
      'A thinner sound with less of the oud’s low end in it': 'The reverse: a mic close to the rose tends to pick up more low end, not less.',
      'A drier attack, because the rose has no strings over it': 'The strings run over the main rose; the issue there is the bowl’s air.',
    },
  },
  ...twoMicChecks(P, OUD_N),
  ...practiceChecks(P, OUD_N, {
    quote: '30–45 cm from the upper face',
    right: 'The upper face, between the main rose and the neck',
    wrong1: 'The main rose, since that is the loudest place on the oud',
    wrong2: 'The bowl, measured around the back of the oud',
    explain: 'Always measure from the part the starting point names. The same distance from the upper face, the main rose or the bridge puts the mic in three different places.',
  }),
];

const symptoms: Symptom[] = [
  {
    id: `${P}.sym.click`,
    observation: 'Too much risha click',
    firstChecks: 'Is the mic aimed straight at the plucking area, or very close? Aim less directly at it, or move a little farther back — and confirm the click is not musically intended.',
    options: ['Cut the high frequencies hard on the oud channel', 'Ask the player to change to a softer risha', 'Aim off the plucking area or back away a little'],
    correct: 'Aim off the plucking area or back away a little',
    explain: 'A mic close to the plucking area hears more of the risha’s click. Change the aim or distance first — and ask whether the click is part of the music.',
    why: {
      'Cut the high frequencies hard on the oud channel': 'EQ also dulls the oud itself. Fix the position first.',
      'Ask the player to change to a softer risha': 'The risha and the playing are the player’s. Change the mic, not the music.',
    },
  },
  {
    id: `${P}.sym.thin`,
    observation: 'Thin — all strings, no body',
    firstChecks: 'Is the mic aimed too far toward the neck? Turn toward more of the face, or move modestly toward the body, keeping clearance.',
    options: ['Turn toward more of the face, keeping the clearance', 'Turn the oud channel up until it sounds full', 'Add a second mic pointed straight into the main rose'],
    correct: 'Turn toward more of the face, keeping the clearance',
    explain: 'A mic aimed mostly at the strings and neck misses the face and the bowl’s air. Turn it toward more of the face, then judge the whole phrase.',
    why: {
      'Turn the oud channel up until it sounds full': 'Louder only seems fuller: the balance comes from where the mic is.',
      'Add a second mic pointed straight into the main rose': 'Fix the one mic first; a second brings its own combining problems — and the rose can boom.',
    },
  },
  {
    id: `${P}.sym.boom`,
    observation: 'Boomy low notes',
    firstChecks: 'Is the mic on the rose’s axis, or very close? Move off the rose, compare a little more distance, and check proximity effect and the room.',
    options: ['Boost the treble until the boom is no longer noticed', 'Move off the rose’s axis and compare a bit farther back', 'Swap to a mic with a much larger capsule instead'],
    correct: 'Move off the rose’s axis and compare a bit farther back',
    explain: 'Close to the rose, the bowl’s air and the proximity effect make some notes build up. Move the mic first, then use EQ only for a specific problem that is left.',
    why: {
      'Boost the treble until the boom is no longer noticed': 'EQ hides it without fixing it. Change the position first.',
      'Swap to a mic with a much larger capsule instead': 'A larger capsule does not fix a mic aimed at the rose, or bass that builds up in the room.',
    },
  },
  {
    id: `${P}.sym.finger`,
    observation: 'Finger noise dominates',
    firstChecks: 'Is the mic pointed at the neck? Redirect it toward the body, and compare whole phrases — not one note.',
    options: ['Gate the channel so it closes between the notes', 'Ask the player to stop sliding between the notes', 'Redirect toward the body and compare whole phrases'],
    correct: 'Redirect toward the body and compare whole phrases',
    explain: 'A mic aimed toward the neck hears the left hand most. Turn it toward the body; judge on whole phrases, where the slides belong to the music.',
    why: {
      'Gate the channel so it closes between the notes': 'A gate cuts the oud’s decay and the ornaments too. Fix the aim.',
      'Ask the player to stop sliding between the notes': 'The slides are part of the music on a fretless neck. Change the mic, not the playing.',
    },
  },
  ...sharedSymptoms(P, OUD_N),
];

const setupTasks: SetupTask[] = [
  {
    id: `${P}.prac.setup1`,
    page: 'practice',
    brief: 'BRIEF 1 · A small stage with a frame drum beside the oud and a floor wedge in front. One channel for the oud; phantom power is available.',
    setups: [
      { id: 'a', label: 'Small condenser about 30 cm out from the upper face, rear to the wedge', ok: true, power: 'phantom', feedback: 'A suggested starting point: the mic’s rear faces the wedge, and it is close enough for the oud to stand out from the drum.' },
      { id: 'b', label: 'Instrument dynamic close by the main rose, angled down, rear to the wedge', ok: true, power: 'none', feedback: 'A suggested starting point for the stage; watch for boom from the rose, and keep clear of the risha.' },
      { id: 'c', label: 'Small condenser closer to the face, about 20 cm, rear toward the wedge', ok: true, power: 'phantom', feedback: 'A suggested closer starting point: more definition against the drum, but more risha click too.' },
      { id: 'd', label: 'Small condenser 2 cm from the main rose, for the most low end', ok: false, power: 'phantom', feedback: 'That close, the rose booms unevenly and invites feedback, and the mic is in the risha’s way.' },
      { id: 'e', label: 'Small omni 1.5 m away, to hear the whole oud naturally', ok: false, power: 'phantom', feedback: 'On a stage beside a drum, an omni that far out hears the drum and the wedge as much as the oud.' },
    ],
    reasons: [DOC_REASON, clearReason(CLEAR), POWER_REASON, { id: 'r.paths', label: 'Any pickup the oud has is labeled as a separate path and checked with the mic', role: 'optional', feedback: 'A fair reason: the mic and the pickup affect each other when you blend them, and they are not the same thing.' }, brandReason(OUD_N), { id: 'r.big', label: 'A large capsule will capture the oud’s body best', role: 'wrong', feedback: 'Capsule size alone does not decide the tone. Check the response and listen.' }],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point measured from the place it names on the oud, clearance from the player, power that matches the mic — and honest labels for any pickup.',
  },
  {
    id: `${P}.prac.setup2`,
    page: 'practice',
    brief: 'BRIEF 2 · A quiet studio, solo oud, a pleasing room. The only spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Instrument dynamic 30–45 cm out from the upper face, aimed between the rose and the neck', ok: true, power: 'none', feedback: 'A suggested starting point; a dynamic needs no phantom. Then try a little farther back.' },
      { id: 'b', label: 'Instrument dynamic about 20 cm from the face, between the roses', ok: true, power: 'none', feedback: 'A suggested closer starting point; the mic needs no phantom. Watch the proximity bass.' },
      { id: 'c', label: 'Small cardioid condenser aimed at the upper face', ok: false, power: 'phantom', feedback: 'A fair position — but this input has no phantom power, and this condenser needs it.' },
      { id: 'd', label: 'Small condenser with an omni capsule, farther back in the room', ok: false, power: 'phantom', feedback: 'A nice idea in this room — but this condenser needs phantom power, which this input does not have.' },
      { id: 'e', label: 'Instrument dynamic resting on the face under the strings', ok: false, power: 'none', feedback: 'Do not rest a mic on the oud: it damps the face, rattles and can mark the finish. Use a stand, clear of the player.' },
    ],
    reasons: [DOC_REASON, clearReason(CLEAR), POWER_REASON, { id: 'r.room', label: 'I will also try farther back, since the room is pleasing', role: 'optional', feedback: 'A fair reason for a studio session: a good room can add to the oud.' }, brandReason(OUD_N), LOUD_REASON],
    explain: 'Two positions pass. What counts is the reasoning: a sensible starting point, clear of the player, and a mic that works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: what moves most of the air when an oud string is plucked?', options: ['The string itself', 'The face, driven by the bridge', 'The bowl’s outer shell'], after: 'Now go EVENT by EVENT through the pluck (or PLAY ONCE) and watch what each event drives.' },
  placement: { prompt: 'Predict: you turn the mic from the upper face toward the main rose. What changes?', options: ['More finger detail', 'More body and bloom', 'It depends on this oud'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  ...STRINGS_PREDICT,
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'The oud’s neck has no frets. What does that mean for the sound a mic hears?',
    options: ['The oud can play only the notes of its open strings, one at a time', 'The strings are stopped by pegs along the neck instead of frets', 'The sound includes the left hand’s slides, even between semitones'],
    correct: 'The sound includes the left hand’s slides, even between semitones',
    explain: 'A fretless neck lets the left hand stop the string (press it down) anywhere and slide between notes. Those slides and the finger sounds are part of the music — a mic toward the neck hears more of them.',
    why: {
      'The oud can play only the notes of its open strings, one at a time': 'The left hand stops the strings along the neck — any pitch, not only the open ones.',
      'The strings are stopped by pegs along the neck instead of frets': 'The pegs only tune the strings. The fingers stop them, directly on the fingerboard.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What are the oud’s three carved rosettes?',
    options: ['Decorations only, glued onto a solid and fully closed face', 'Openings that let the bowl’s air breathe in and out', 'Supports for the bridge, under the strings’ pull'],
    correct: 'Openings that let the bowl’s air breathe in and out',
    explain: 'The rosettes are carved lattices over sound holes: the bowl’s air moves through them, a big part of the warm bloom.',
    why: {
      'Decorations only, glued onto a solid and fully closed face': 'They are carved lattices over real openings in the face.',
      'Supports for the bridge, under the strings’ pull': 'The bridge sits low on the face; the rosettes are openings, not supports.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A string is plucked exactly at its middle. Which of its vibration shapes does the pluck drive?',
    options: ['All of its shapes, each one just as hard', 'Only the even ones — the odd ones stay silent', 'Only the odd ones — the even ones stay silent'],
    correct: 'Only the odd ones — the even ones stay silent',
    explain: 'The more a shape moves at the spot where the risha plucks, the more the pluck drives it. Each even shape has a still point at the middle, so a pluck there does not drive it.',
    why: {
      'All of its shapes, each one just as hard': 'The risha touches one spot; a shape with a still point there is not driven at all.',
      'Only the even ones — the odd ones stay silent': 'It is the other way around: every even shape has a still point at the middle, so it stays silent.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Why might a mic right by the main rose make some notes boom?',
    options: ['The strings are thickest and loudest right over the rose', 'The bowl’s air breathes there, so some notes build up', 'The rose is where the face moves the most of all'],
    correct: 'The bowl’s air breathes there, so some notes build up',
    explain: 'The bowl’s air moves through the rose. Close to it, a directional mic’s proximity effect adds even more low end, and some notes boom more than others.',
    why: {
      'The strings are thickest and loudest right over the rose': 'Each string has the same thickness along its whole length. The rose is where the bowl’s air moves.',
      'The rose is where the face moves the most of all': 'The rose is an opening; the face moves most around the bridge.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'What must a stand mic stay out of, around a seated oud player?',
    options: ['The front of the oud, so the audience can see it clearly', 'The risha’s arc, the left hand, the pegbox and their view', 'The space behind the chair, where all of the cables are run'],
    correct: 'The risha’s arc, the left hand, the pegbox and their view',
    explain: 'The risha works over the face, the left hand along the neck, the pegbox swings as the player moves, and the player needs a clear view. In front of the oud is usually where a mic comes in.',
    why: {
      'The front of the oud, so the audience can see it clearly': 'In front is usually where the mic goes. The player’s space is what to keep clear.',
      'The space behind the chair, where all of the cables are run': 'Cables need a route, but the mic must stay clear of the player’s hands, the pegbox and the player’s view.',
    },
  },
  hearingDiag(OUD_N),
];

export const C13_LESSON: Lesson = {
  id: 'C13',
  labId: 'strings',
  title: 'Oud',
  subtitle: 'A fretless lute with a deep bowl: one mic at the upper face, closer in, or by the main rose',
  noun: { one: 'oud', many: 'ouds' },
  model: C13_MODEL,
  micTypeIds: ['sdcCard', 'instDynCard'],
  zones: C13_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [setupOrder(P, OUD_N, 'Have the player stop; place the mic in front of the upper face; check the risha arc, the pegbox and the sight line')],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A plucked, short-necked lute: a thin wooden face with carved rosettes (also called roses) over a deep, rounded bowl built of thin staves, a bridge low on the face, and a fretless neck with its pegbox bent sharply back. It is played with a long plectrum, the risha.', src: 'MFA-NAHAT' },
    { title: 'WHERE YOU MEET IT', text: 'Across the music of the Middle East, North Africa and beyond — solo, with a singer, with frame drums and in larger ensembles; on stage and in the studio. This lesson covers studio recording and live sound.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Melody and ornament: quick risha strokes, tremolo, slides between notes — including notes between the semitones — and a warm, blooming low end. Ask how much risha click and finger movement belong in the sound.', src: 'MFA-NAHAT' },
    { title: 'ITS SIZE', text: 'This lab draws one typical oud: a face about 49 cm long and 36 cm wide, a bowl about 18 cm deep, a string length of about 60 cm, and eleven strings in six courses: five pairs and one single string. The two strings of a pair are plucked as one. Ouds, course counts and strings vary — check the one in front of you.', src: 'LESSON' },
  ],
  sound: {
    stages: [
      { title: 'The risha plucks', text: 'The risha pulls a course aside and lets it go — near the bridge, level with the small roses. That release is where the ATTACK, the click at the start of the note, begins.' },
      { title: 'The string swings', text: 'Released, the string swings between its two still ends — the bridge and the nut, or the finger on the fretless neck. The drawing shows its lowest shape, one long curve, with the movement many times larger than it really is.' },
      { title: 'The bridge drives the face', text: 'Each swing tugs at the bridge, so it rocks and drives the thin face. The face moves the air around it, and the air inside the bowl too.' },
      { title: 'Sound leaves', text: 'Sound leaves from the face around the bridge and through the three rosettes, where the bowl’s air breathes in and out. The ringing that follows is the BODY of the note — the bloom.' },
    ],
    attack: 'The start of the note: the risha releasing a string — a click that can be quick and percussive. It is heard most directly near the plucking area; a very close mic there can make the attacks too percussive.',
    body: 'The note’s ring: the strings, the face and the bowl’s air together, leaving the face and the rosettes. A mic toward the main rose hears more bloom, and some boom if it is very close. A mic toward the neck hears more strings and slides. These are tendencies; ouds vary.',
    head: { diameterMm: OUD.roseMainD.mm, rods: 0, label: 'the main rose', strikeSrc: 'MFA-NAHAT' },
  },
  setting: {
    items: [
      { id: 'player', label: 'the player and the oud', short: 'PLAYER', note: 'Seated, the bowl on the right thigh, the face to the audience, the neck to the left. Keep every mic, stand and cable out of the risha arc, the left hand’s space, the pegbox’s swing and the player’s view.', prov: { kind: 'illustrative', reason: 'a typical seated posture' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'chair', label: 'the chair', short: 'CHAIR', note: 'Behind the player. Keep stand legs clear of the chair and the player’s feet; mark its place and angle for a repeatable session.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'FLOOR SPACE', scene: 'kit' },
      { id: 'vocal', label: 'the vocal mic (a singing oud player)', short: 'VOCAL MIC', note: 'Above the oud, in front of the mouth. The voice reaches the oud mic and the oud reaches the vocal mic: plan both together.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SPILL', scene: 'kit' },
      { id: 'riq', label: 'the frame-drum player', short: 'FRAME DRUM', note: 'Beside the oud player. A riq (a small frame drum with jingles) and other frame drums are loud and bright next to an oud. A closer oud mic and a separate mic for the drum help the balance.', prov: { kind: 'illustrative', reason: 'a typical small ensemble' }, tag: 'SPILL', scene: 'kit' },
      { id: 'wedge', label: 'the player’s floor wedge (monitor)', short: 'WEDGE', note: 'In front, facing back at the player. A mic aimed at the oud has the wedge behind and below it, so aim the mic’s rejection at the wedge.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'pa', label: 'the PA', short: 'PA', note: 'At the front corners, facing the audience. Its sound fills the stage and can ring through the oud’s body into a close mic.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FEEDBACK', scene: 'stage', planIds: ['paL', 'paR'] },
      { id: 'audience', label: 'the audience', short: 'AUDIENCE', note: 'Beyond the stage edge. The level the room needs decides how close a mic must be — or whether a pickup helps.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a quiet, pleasing room a farther mic blends the oud with the space. Listen to the room before you decide.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM', scene: 'studio' },
    ],
    stage: 'LIVE: a wedge in front, percussion to one side, the PA facing out. Keep unneeded monitor sends low, and test the level the audience and the player need.',
    studio: 'STUDIO: no wedges, time to try many placements, and a room that can be part of the sound. Stop the player before each move.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic setup for a given oud, player and room, describe an alternative position, and explain what would justify a second path. With a real oud and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'oud', label: 'Oud (courses, strings, risha)', kind: 'text' },
      { id: 'mic', label: 'Mic type and pattern', kind: 'choice', choices: ['small condenser', 'dynamic', 'large condenser', 'other'] },
      { id: 'paths', label: 'Other paths (a pickup)', kind: 'text' },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, and from which point', kind: 'text' },
      { id: 'notes', label: 'What you heard: risha, slides, bloom (in words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'Every oud dimension — face 490 × 360, bowl 180, string length 600, neck 200, pegbox 190 at 60°, the rosettes’ places and sizes — is a drawing default (oud/GEOMETRY_PROPOSAL.md: no oud dimension was read).', dims: [] },
    { text: 'The player’s posture and reach, and the seated height (the face’s center line 70 cm above the floor): drawing defaults. No HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The keep-off margins (face 8 mm, strings 10 mm, bridge 6 mm) and the pegbox’s 25 cm swing: illustrative.', dims: ['oud'] },
    { text: 'The 20 cm face start is drawn ± 5 cm from “maybe 8 inches … more or less”; the stage start’s 6 cm nearest edge is the lab’s clearance.', dims: [] },
    { text: 'The wedge, the frame-drum player and the PA positions — a typical layout.', dims: [] },
  ],
  live: { wedges: C13_WEDGES },
  accuracyDetail: ACCURACY(OUD_N, 'one typical oud, every size drawn rather than measured'),
  copy: C13_COPY,
};
