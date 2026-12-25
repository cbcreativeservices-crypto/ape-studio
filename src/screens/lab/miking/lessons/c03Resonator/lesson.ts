/**
 * C03 RESONATOR GUITAR — the lesson's pages as DATA. Words from the owner's
 * lesson (docs/labs/miking/source_text/Resonator-Guitar-Dobro-Miking-
 * Technique.txt, "L<n>" in COMMENTS only) with the fixes RS-01 … applied
 * (CORRECTIONS_LOG.md). Starting-points voice; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupTask, Symptom } from '../../engine/model/types.ts';
import { ACCURACY, brandReason, clearReason, contextChecks, DOC_REASON, hearingCheck, hearingDiag, LOUD_REASON, micChecks, POWER_REASON, practiceChecks, setupOrder, sharedSymptoms, STRINGS_PREDICT, twoMicChecks } from '../shared/guitars/stringsContent.ts';
import { C03_MODEL, C03_WEDGES, C03_ZONES } from './geometry.ts';
import { C03_COPY, RESO } from './copy.ts';

const P = 'rs';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the resonator guitar',
    goal: 'Get to know the resonator guitar, both square-neck (played lap style) and round-neck (played upright): what it is, where you meet it, its job, and its parts, before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The strings drive a bridge on a thin metal cone, and the cone radiates through the coverplate and the ports. Look at the instrument — never open it — and ask how it will be played.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a pluck becomes sound — the string, the bridge, the cone under the coverplate — and where the sound leaves.',
    credit: { scenarios: [`${P}.snd.1`, `${P}.snd.2`, `${P}.snd.3`], interactive: 'soundPath', note: 'Step through the pluck to the end (or play it once), and answer the three checks.' },
    takeaway: 'It is still a string instrument: the strings start the sound. But a metal cone, not a wooden top, does most of the radiating — through the coverplate and the ports — and that is the resonator’s voice.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know the space around a resonator player: the bar, the picking hand and the posture. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: [`${P}.set.1`, `${P}.set.2`, `${P}.set.3`], note: 'Answer the three checks.' },
    takeaway: 'The bar, the picking hand and the player’s posture set the keep-clear space. Do not touch the cone or the coverplate: that is for the owner or a qualified repairer. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the resonator by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: [`${P}.mic.1`, `${P}.mic.2`, `${P}.mic.3`, `${P}.mic.4`, `${P}.rec.1`], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A condenser can reveal detail; a dynamic is a robust close option; a clip-on mini moves with the instrument — never mounted on the cone or the coverplate. A mic’s maximum SPL is not a hearing limit.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — facing the coverplate and upper body, a little off the picking hand — then move the mic and see what changes.',
    credit: { scenarios: [`${P}.place.1`, `${P}.place.2`, `${P}.place.3`, `${P}.rec.2`], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, measured from the coverplate — there is no flat-top sound hole here. Move a few centimeters at a time, then change distance; keeping clear of the bar and the picking hand comes first.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the floor wedge — with the instrument face up in the lap — and know what a pattern cannot do.',
    credit: { scenarios: [`${P}.ctx.1`, `${P}.ctx.2`, `${P}.ctx.studio`, `${P}.rec.3`], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Use the mic’s actual pattern to aim its rejection at the wedge; a supercardioid has a small rear lobe. On a loud stage the pickup may carry the level. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why two views of one resonator can sound hollow together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: [`${P}.two.1`, `${P}.two.2`, `${P}.two.3`, `${P}.two.4`], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics hear the instrument at different times, so their mix has comb notches. Flipping polarity turns the signal upside down; it does not remove a delay. Start with one reliable mic; add a second only for a clear purpose.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the simple causes first: position, aim, the player’s movement, the signal paths, gain and polarity. Never touch or adjust the cone: a rattle goes to the owner or a qualified repairer.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one resonator mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second channel.',
    credit: { scenarios: [`${P}.prac.order`, `${P}.prac.gain`, `${P}.prac.setup1`, `${P}.prac.setup2`, `${P}.prac.3`, `${P}.mix.1`, `${P}.mix.2`, `${P}.mix.3`], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real instrument.' },
    takeaway: 'To pass, choose a stable, playable position, check power and level, check any blend in mono, and keep everything off the resonator hardware. Choosing by brand or by the “loudest spot” does not pass.',
  },
};

const scenarios: MikingScenario[] = [
  {
    id: `${P}.snd.1`,
    page: 'sound',
    prompt: 'What does most of the radiating on a resonator guitar?',
    options: ['A metal cone under the coverplate, driven by the bridge', 'The strings themselves, straight out into the whole room', 'The wooden back, against the player’s body'],
    correct: 'A metal cone under the coverplate, driven by the bridge',
    explain: 'The bridge sits on a thin spun-metal cone; the cone works like a loudspeaker, and its sound leaves through the coverplate and the ports. The strings still start it all.',
    why: {
      'The strings themselves, straight out into the whole room': 'Strings move little air. They drive the bridge and the cone.',
      'The wooden back, against the player’s body': 'The back is closed off by the player; the cone, under the coverplate, radiates most.',
    },
  },
  {
    id: `${P}.snd.2`,
    page: 'sound',
    prompt: 'An open string is plucked exactly at its middle. Which of its shapes can that pluck set moving?',
    options: ['All of them equally, because the whole string moves', 'Only the even ones; the odd shapes stay silent', 'Only the odd ones; the even shapes stay silent'],
    correct: 'Only the odd ones; the even shapes stay silent',
    explain: 'How strongly a pluck drives a shape depends on how much that shape moves at the spot you pluck. Every even shape has a still point at the exact middle.',
    why: {
      'All of them equally, because the whole string moves': 'The pick touches one spot. It drives each shape only as much as that shape moves there.',
      'Only the even ones; the odd shapes stay silent': 'The reverse: the even shapes have a still point at the middle.',
    },
  },
  {
    id: `${P}.snd.3`,
    page: 'sound',
    prompt: 'Is a resonator with one cone the same sound source as one with three?',
    options: ['Yes: resonators all radiate in exactly the same way', 'Yes, as long as the coverplates look the same', 'No: one cone and three cones radiate differently'],
    correct: 'No: one cone and three cones radiate differently',
    explain: 'A spider bridge sits on a metal spider frame over the cone; a biscuit bridge sits on a small wooden disc (the biscuit) fastened to the cone’s top. A single cone with a spider bridge, a single cone with a biscuit bridge and a three-cone design each send out sound in their own way. Look at the instrument — without opening it — and test by ear.',
    why: {
      'Yes: resonators all radiate in exactly the same way': 'Designs differ: one cone or three, spider or biscuit bridge, the body and its ports.',
      'Yes, as long as the coverplates look the same': 'What is under the coverplate decides it. Listen around the instrument first.',
    },
  },
  hearingCheck(P, RESO),
  {
    id: `${P}.set.2`,
    page: 'setting',
    prompt: 'In lap style, the coverplate faces up. How should the mic be set up?',
    options: ['Straight down from above, right over the middle of the cone', 'A boom from the side, clear of the bar and the picking hand', 'Clamped to the coverplate, so it moves with the instrument'],
    correct: 'A boom from the side, clear of the bar and the picking hand',
    explain: 'Bring a boom in from the side so the capsule sees the instrument without crossing the bar’s path, the picking hand or the player leaning over it. Confirm their full reach first.',
    why: {
      'Straight down from above, right over the middle of the cone': 'That puts the stand in the player’s space, and aiming at the cone’s center is one experiment, not a rule.',
      'Clamped to the coverplate, so it moves with the instrument': 'Never clamp to the coverplate or the cone: they are delicate, and part of the sound.',
    },
  },
  {
    id: `${P}.set.3`,
    page: 'setting',
    prompt: 'You hear a rattle from the coverplate during soundcheck. What do you do?',
    options: ['Open the coverplate and tighten the cone’s screw', 'Stop, and ask the owner or a qualified repairer', 'Move the mic closer to hear where the rattle is'],
    correct: 'Stop, and ask the owner or a qualified repairer',
    explain: 'Check whether you still hear the rattle with the mic muted. If you do, it comes from the instrument. Never open the coverplate or adjust the cone, bridge or screws for a mic problem.',
    why: {
      'Open the coverplate and tighten the cone’s screw': 'The cone is delicate and its setup is model-specific. That is never a miking step.',
      'Move the mic closer to hear where the rattle is': 'The rattle comes from the instrument, so moving the mic will not fix it. Stop, and ask the owner or a qualified repairer.',
    },
  },
  {
    id: `${P}.rec.1`,
    page: 'microphone',
    prompt: 'FROM EARLIER · Where does the cone’s sound leave the instrument?',
    options: ['Through a round sound hole, just under the strings', 'Through the headstock, at the end of the neck', 'Through the coverplate’s holes and the sound ports'],
    correct: 'Through the coverplate’s holes and the sound ports',
    explain: 'There is no flat-top sound hole here: the cone radiates through the perforated coverplate, and the air inside also leaves through the ports on the upper body.',
    why: {
      'Through a round sound hole, just under the strings': 'That is a flat-top guitar. A resonator has a coverplate and ports instead.',
      'Through the headstock, at the end of the neck': 'The headstock holds the tuners; the cone radiates through the coverplate.',
    },
  },
  {
    id: `${P}.mic.1`,
    page: 'microphone',
    prompt: 'A cardioid condenser or a dynamic on the resonator: how do you choose?',
    options: ['Only a condenser: a dynamic cannot hear a metal cone properly', 'By the job: detail in a quiet room, robustness on a loud stage', 'By the brand most players use, since it suits the cone best of all'],
    correct: 'By the job: detail in a quiet room, robustness on a loud stage',
    explain: 'A cardioid condenser can reveal detail; a dynamic can be a robust close option. Choose for sensitivity, pattern, stage level and the tone wanted.',
    why: {
      'Only a condenser: a dynamic cannot hear a metal cone properly': 'Dynamics are used close on resonators too. Choose by the job.',
      'By the brand most players use, since it suits the cone best of all': 'Choose by properties and listening, not by a brand.',
    },
  },
  ...micChecks(P, RESO),
  {
    id: `${P}.place.1`,
    page: 'placement',
    prompt: 'The guitar starting points say “near the sound hole”. Why can’t you copy that onto a resonator as it is?',
    options: ['Resonators are much too loud to be miked with a stand at all', 'It has a coverplate over a cone, not a flat-top sound hole', 'Its sound leaves only from the back, toward the player'],
    correct: 'It has a coverplate over a cone, not a flat-top sound hole',
    explain: 'You cannot copy a flat-top guitar’s sound-hole advice straight onto a resonator: the cone radiates through the coverplate and the ports. Listen around the instrument, then begin at the coverplate and upper body.',
    why: {
      'Resonators are much too loud to be miked with a stand at all': 'They are miked with stands all the time; the reference point is the coverplate.',
      'Its sound leaves only from the back, toward the player': 'Most of it leaves through the coverplate and the ports, out of the instrument’s face.',
    },
  },
  {
    id: `${P}.place.2`,
    page: 'placement',
    prompt: 'The sound is piercing and metallic. What is a good first move?',
    options: ['Cut the treble hard on the channel until the sound softens', 'Move to a new coverplate spot, change the angle, or step back', 'Move even closer, right onto the middle of the cone'],
    correct: 'Move to a new coverplate spot, change the angle, or step back',
    explain: 'A mic very close to one spot on the coverplate hears a narrow, sharp part of the sound. Move off that spot by a few centimeters, change the angle, or move back for a broader view.',
    why: {
      'Cut the treble hard on the channel until the sound softens': 'EQ hides the symptom; the position is the cause. Move first.',
      'Move even closer, right onto the middle of the cone': 'Moving closer to one spot makes the view narrower still.',
    },
  },
  {
    id: `${P}.place.3`,
    page: 'placement',
    prompt: 'The sound is thin and all pick. What is the mic probably hearing?',
    options: ['Too much of the cone and too little of the strings', 'Mostly the strings and neck, too little of the cone', 'The room only, because it is much too far away'],
    correct: 'Mostly the strings and neck, too little of the cone',
    explain: 'A view dominated by the strings and the neck misses the cone. Include more of the off-center coverplate region, or move back slightly.',
    why: {
      'Too much of the cone and too little of the strings': 'That tends to sound metallic and sharp, not thin and all pick.',
      'The room only, because it is much too far away': 'A distant mic sounds roomy, not all pick. The view is the problem.',
    },
  },
  {
    id: `${P}.rec.2`,
    page: 'placement',
    prompt: 'FROM EARLIER · In lap style, what must the mic and its boom stay clear of?',
    options: ['The front of the instrument, so the audience can see it', 'The floor beside the chair, where the DI box usually sits', 'The bar’s path, the picking hand and the leaning player'],
    correct: 'The bar’s path, the picking hand and the leaning player',
    explain: 'The bar travels the whole neck, the picking hand works over the coverplate, and the player leans over the instrument. A bar or an arm must never be able to hit the mic.',
    why: {
      'The front of the instrument, so the audience can see it': 'The boom usually comes in from the side that faces the audience. The space to protect is the player’s.',
      'The floor beside the chair, where the DI box usually sits': 'Cables need a route, but first keep the mic clear of the bar, the hand and the player.',
    },
  },
  ...contextChecks(P, RESO),
  {
    id: `${P}.ctx.studio`,
    page: 'context',
    prompt: 'In the studio, when does a second mic make sense on the resonator?',
    options: ['Whenever the room is large enough to hold two mic stands', 'When the first mic is quieter than the other channels', 'When it adds a distinct view, such as a farther overall one'],
    correct: 'When it adds a distinct view, such as a farther overall one',
    explain: 'Start with one reliable mic. Add a second only for a distinct purpose, such as a farther overall view to go with a closer cone view, and check the pair in mono.',
    why: {
      'Whenever the room is large enough to hold two mic stands': 'Room for a stand is not a reason. A second view needs a purpose.',
      'When the first mic is quieter than the other channels': 'Level comes from gain, not from another mic.',
    },
  },
  {
    id: `${P}.rec.3`,
    page: 'context',
    prompt: 'FROM EARLIER · The pickup and the mic are both live. What is the pickup?',
    options: ['A second microphone hidden inside the coverplate', 'A separate electrical path, not a microphone hearing air', 'The same signal as the mic, sent along a cable'],
    correct: 'A separate electrical path, not a microphone hearing air',
    explain: 'A cone or bridge pickup, or an imaging pedal’s output, is an electrical source — not a capsule hearing the air. Label it, and check it with the mic in mono.',
    why: {
      'A second microphone hidden inside the coverplate': 'A pickup senses the instrument electrically; it does not hear the air.',
      'The same signal as the mic, sent along a cable': 'It has its own response and timing — which is why the blend needs a mono check.',
    },
  },
  ...twoMicChecks(P, RESO),
  ...practiceChecks(P, RESO, {
    quote: '20–45 cm from the coverplate',
    right: 'The coverplate, the part the mic is facing',
    wrong1: 'The headstock, since that is easy to see',
    wrong2: 'The back of the body, under the player',
    explain: 'Always measure from the part the starting point names: here, the coverplate. On a resonator there is no flat-top sound hole to measure from.',
  }),
];

const symptoms: Symptom[] = [
  {
    id: `${P}.sym.thin`,
    observation: 'A thin, all-pick sound',
    firstChecks: 'Is the mic dominated by the strings and neck? Include more of the off-center resonator area, or move back slightly.',
    options: ['Turn the channel up until the thin sound feels full again', 'Include more of the off-center coverplate, or move back', 'Add a second mic aimed at the strings near the neck'],
    correct: 'Include more of the off-center coverplate, or move back',
    explain: 'A view of the strings and neck misses the cone. Change the view first.',
    why: {
      'Turn the channel up until the thin sound feels full again': 'Louder only seems fuller: the balance comes from where the mic is.',
      'Add a second mic aimed at the strings near the neck': 'That adds more of what is already too much. Fix the one mic first.',
    },
  },
  {
    id: `${P}.sym.metal`,
    observation: 'A piercing, metallic tone',
    firstChecks: 'Is the mic extremely close to one coverplate region? Move off that spot, change angle, or take a broader view.',
    options: ['Cut the high frequencies hard until it is quite dull', 'Move the mic right onto the cone’s center', 'Move to a new spot, change the angle, or step back'],
    correct: 'Move to a new spot, change the angle, or step back',
    explain: 'One close spot gives a narrow, sharp view. Move, then judge.',
    why: {
      'Cut the high frequencies hard until it is quite dull': 'EQ dulls the whole instrument; the position is the cause.',
      'Move the mic right onto the cone’s center': 'Moving closer to one spot makes the view narrower still. Never touch the coverplate.',
    },
  },
  {
    id: `${P}.sym.move`,
    observation: 'The tone changes while the player plays',
    firstChecks: 'Does the instrument rotate or slide away? Work with the player’s normal movement; use a suitable clip or the pickup if needed.',
    options: ['Ask the player to sit completely still for the whole of the set', 'Turn the mic up whenever they turn away from it', 'Work with their movement; try a suitable clip or the pickup'],
    correct: 'Work with their movement; try a suitable clip or the pickup',
    explain: 'Players move. Mark a comfortable playing zone, or use a mount that moves with the instrument.',
    why: {
      'Ask the player to sit completely still for the whole of the set': 'The performance comes first. Adapt the mic to it.',
      'Turn the mic up whenever they turn away from it': 'Riding the fader cannot follow every move; change the mount or the zone.',
    },
  },
  ...sharedSymptoms(P, RESO),
];

const setupTasks: SetupTask[] = [
  {
    id: `${P}.prac.setup1`,
    page: 'practice',
    brief: 'BRIEF 1 · A square-neck resonator played lap style on a fairly loud bluegrass stage, a wedge in front. One channel; phantom power is available.',
    setups: [
      { id: 'a', label: 'Small condenser on a boom from the side, 20–45 cm from the coverplate, rear toward the wedge', ok: true, power: 'phantom', feedback: 'A suggested starting point, from the side, clear of the bar and hand, its rear toward the wedge.' },
      { id: 'b', label: 'Instrument dynamic on a side boom, about 20 cm from the coverplate, off the picking hand', ok: true, power: 'none', feedback: 'A robust close option at a suggested starting point.' },
      { id: 'c', label: 'Clip-on mini on a suitable body clip, capsule toward the coverplate’s edge', ok: true, power: 'phantom', feedback: 'A suggested starting point, and the mic moves with the instrument. Never mount it on the cone.' },
      { id: 'd', label: 'Mic stand straight up over the cone, 5 cm above its center', ok: false, power: 'phantom', feedback: 'That puts the stand in the way of the player and the bar, and one close spot sounds narrow. Come in from the side.' },
      { id: 'e', label: 'Clip the mini onto the coverplate itself, aimed at the cone', ok: false, power: 'phantom', feedback: 'Never mount a mic on the coverplate or the cone: they are delicate and part of the sound.' },
    ],
    reasons: [DOC_REASON, clearReason('the bar, the picking hand and the leaning player'), POWER_REASON, { id: 'r.null', label: 'Aiming the mic’s rejection toward the wedge helps against feedback', role: 'optional', feedback: 'A fair reason for a live show — though no position alone prevents feedback.' }, brandReason(RESO), LOUD_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point measured from the coverplate, clearance from the bar and the hands, power that matches the mic — and nothing on the resonator hardware.',
  },
  {
    id: `${P}.prac.setup2`,
    page: 'practice',
    brief: 'BRIEF 2 · A quiet studio, a round-neck resonator played upright. The only spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Instrument dynamic 20–45 cm from the coverplate and upper body, a little to one side of the picking hand', ok: true, power: 'none', feedback: 'A suggested starting point; a dynamic needs no phantom.' },
      { id: 'b', label: 'Instrument dynamic about 20 cm from the coverplate, then compared with a spot farther back', ok: true, power: 'none', feedback: 'A suggested starting point; it needs no phantom.' },
      { id: 'c', label: 'Small condenser facing the coverplate', ok: false, power: 'phantom', feedback: 'A fair position — but this input has no phantom power, and this condenser needs it.' },
      { id: 'd', label: 'Clip-on mini near the coverplate’s edge', ok: false, power: 'phantom', feedback: 'This miniature condenser needs phantom power, which this input does not have.' },
      { id: 'e', label: 'Instrument dynamic resting on the coverplate, aimed into its holes', ok: false, power: 'none', feedback: 'Never rest anything on the coverplate. Keep the mic off the hardware.' },
    ],
    reasons: [DOC_REASON, clearReason('the bar or slide, the picking hand and the player as they turn'), POWER_REASON, { id: 'r.listen', label: 'I will listen around the instrument before committing to a spot', role: 'optional', feedback: 'A fair reason: the cone and the ports radiate differently.' }, brandReason(RESO), LOUD_REASON],
    explain: 'Two positions pass. What counts is the reasoning: a sensible starting point measured from the coverplate, clear of the player, and a mic that works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: what moves most of the air on a resonator?', options: ['The strings themselves', 'A metal cone, driven by the bridge', 'The wooden back'], after: 'Now go EVENT by EVENT through the pluck (or PLAY ONCE) and watch what each event drives.' },
  placement: { prompt: 'Predict: you move the mic from about 30 cm out to about 20 cm from the coverplate. What changes?', options: ['More of the cone’s metallic voice', 'More of the room', 'It depends on this resonator'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  ...STRINGS_PREDICT,
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is under a resonator guitar’s coverplate?',
    options: ['A round sound hole like a flat-top guitar', 'A thin metal cone the bridge sits on', 'A pickup that makes the instrument louder'],
    correct: 'A thin metal cone the bridge sits on',
    explain: 'The bridge sits on one or more spun-metal cones; the coverplate protects them and lets their sound out.',
    why: {
      'A round sound hole like a flat-top guitar': 'A resonator has a coverplate and ports, not a flat-top sound hole.',
      'A pickup that makes the instrument louder': 'Some resonators have a pickup, but every coverplate has a cone under it.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'How is a square-neck resonator usually played?',
    options: ['Face up across the lap, with a steel bar on the strings', 'Upright like a guitar, fretted with the fingers', 'Standing on the floor, bowed like a cello'],
    correct: 'Face up across the lap, with a steel bar on the strings',
    explain: 'Square-neck resonators are built for lap style: face up, a steel bar on the strings. Round-neck ones are played upright.',
    why: {
      'Upright like a guitar, fretted with the fingers': 'That is the round-neck kind. The square neck is for lap style.',
      'Standing on the floor, bowed like a cello': 'It is plucked, not bowed — and it lies in the lap.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A string is plucked exactly at its middle. Which of its vibration shapes does the pluck drive?',
    options: ['All of its shapes, each one just as hard', 'Only the odd ones — the even ones stay silent', 'Only the even ones — the odd ones stay silent'],
    correct: 'Only the odd ones — the even ones stay silent',
    explain: 'A pluck drives each shape only as much as that shape can move where the pick touches; every even-numbered shape has a still point at the middle.',
    why: {
      'All of its shapes, each one just as hard': 'The pick touches one spot; a shape with a still point there is not driven at all.',
      'Only the even ones — the odd ones stay silent': 'It is the other way around: every even shape has a still point at the middle, so it stays silent.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Where does a resonator’s sound mostly leave from?',
    options: ['A round sound hole between the bridge and neck', 'The back, toward the player’s body', 'The coverplate’s holes and the sound ports'],
    correct: 'The coverplate’s holes and the sound ports',
    explain: 'The cone radiates through the perforated coverplate; the ports let the body’s air out too.',
    why: {
      'A round sound hole between the bridge and neck': 'That is a flat-top. A resonator radiates through its coverplate and ports.',
      'The back, toward the player’s body': 'The back faces the player and radiates little.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'You notice a loose screw on the coverplate during setup. What do you do?',
    options: ['Tighten it a little, so it stops rattling into the mic', 'Tape the coverplate down so the rattle is muffled', 'Leave it, and tell the owner or a qualified repairer'],
    correct: 'Leave it, and tell the owner or a qualified repairer',
    explain: 'The cone and its hardware are delicate and model-specific. Never adjust them as part of miking.',
    why: {
      'Tighten it a little, so it stops rattling into the mic': 'Tightening the instrument’s screws is never part of miking. Leave it to the owner or a qualified repairer.',
      'Tape the coverplate down so the rattle is muffled': 'Taping or blocking the coverplate damps the sound and can mark the finish.',
    },
  },
  hearingDiag(RESO),
];

export const C03_LESSON: Lesson = {
  id: 'C03',
  labId: 'strings',
  title: 'Resonator Guitar',
  subtitle: 'Square neck in the lap, round neck upright — the cone under the coverplate',
  noun: { one: 'resonator', many: 'resonators' },
  model: C03_MODEL,
  micTypeIds: ['sdcCard', 'instDynCard', 'clipCond'],
  zones: C03_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [setupOrder(P, RESO, 'Have the player stop; place the mic facing the coverplate from the side; check that the bar and hands have room')],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A guitar whose strings drive a bridge on a thin metal cone — one cone, or three — under a perforated metal coverplate. The cone radiates like a loudspeaker, giving a bright, metallic, cutting voice. It is still a string instrument: the strings start the sound.', src: 'NAT-TECH' },
    { title: 'WHERE YOU MEET IT', text: 'Bluegrass, blues, country and roots music, on stage and in the studio — the square-neck kind played face up in the lap with a steel bar, the round-neck kind upright, fretted or with a slide.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Slide melodies and fills that cut through a band, plus rolls and chords. Ask how it will be played — bar or fingers, picks, how loud — and how the player moves or turns.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'This lab draws a single 9.5 in (24 cm) cone under the coverplate, in a guitar-sized body (drawn like a dreadnought guitar; real resonator bodies and cones vary).', src: 'NAT-TECH' },
  ],
  sound: {
    stages: [
      { title: 'The pick pulls a string', text: 'A pick, a finger or a fingerpick pulls a string aside and lets it go. That release is where the ATTACK begins. In lap style, a steel bar on the string sets the length that vibrates.' },
      { title: 'The string swings', text: 'Released, the string swings between its two still ends: the bridge at one end, and the nut, the bar or a fret at the other. The drawing shows its lowest shape, one long curve, with the movement many times larger than it really is.' },
      { title: 'The bridge drives the cone', text: 'The bridge sits on a thin metal cone. Each swing rocks the bridge and drives the cone, like a loudspeaker cone under the coverplate.' },
      { title: 'Sound leaves', text: 'The cone’s sound leaves through the coverplate’s holes and the ports on the upper body, with a little from the strings. The cone, the body and the strings ringing together are the BODY of the sound.' },
    ],
    attack: 'The start of the note: the pick and the bar on the strings. It is heard most directly near the strings and the neck — a mic there hears more pick and slide.',
    body: 'The ring: the cone and the body. It leaves through the coverplate and the ports — a mic toward the cone region hears more of the resonator’s character. Both are tendencies; resonators differ.',
    head: { diameterMm: 241.3, rods: 0, label: 'the cone', strikeSrc: 'NAT-TECH' },
  },
  setting: {
    items: [
      { id: 'player', label: 'the player and the resonator', short: 'PLAYER', note: 'In lap style, the player sits behind the instrument and leans over it. The bar travels along the neck, and the picking hand works over the coverplate. Keep all of that space clear.', prov: { kind: 'illustrative', reason: 'a typical posture' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'chair', label: 'the chair', short: 'CHAIR', note: 'Behind the player. A side boom’s stand shares the floor with the chair and the player’s feet.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'FLOOR SPACE', scene: 'kit' },
      { id: 'di', label: 'DI box and pickup cable', short: 'DI', note: 'A cone or bridge pickup is an electrical path, not a microphone. Route its cable clear of the feet.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SIGNAL PATH', scene: 'kit' },
      { id: 'wedge', label: 'the player’s floor wedge (monitor)', short: 'WEDGE', note: 'In front of the player, facing back. In lap style, a mic over the coverplate has the wedge below it and off to its side.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'band', label: 'the band: bass amp and drums', short: 'BAND', note: 'Upstage. In a bluegrass band, the banjo, the bass and the voices can spill into the resonator mic too.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL', scene: 'stage', planIds: ['bassAmp', 'kit'] },
      { id: 'pa', label: 'the PA', short: 'PA', note: 'At the front corners, facing the audience. A bright resonator mic can feed back if the PA reaches it.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FEEDBACK', scene: 'stage', planIds: ['paL', 'paR'] },
      { id: 'audience', label: 'the audience', short: 'AUDIENCE', note: 'Beyond the stage edge.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a studio, both the direct sound and the reflections from the room and the floor change as the mic or the instrument moves.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: a wedge in front, the band and its voices around the player, the PA facing out. Close positions give more gain before feedback; a pickup may supply the level you need.',
    studio: 'STUDIO: no wedges, and time to try many placements. Stop the player before each move. Check the room, the floor and the neighbors before committing.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic setup for a given resonator, posture and room, describe an alternative view, and explain what would justify a second channel. With a real instrument and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'inst', label: 'Instrument (cones, neck, pickup)', kind: 'text' },
      { id: 'posture', label: 'Posture', kind: 'choice', choices: ['lap style', 'upright'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser', 'dynamic', 'clip-on mini', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, and from which point', kind: 'text' },
      { id: 'notes', label: 'What you heard (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The player’s posture and reach (lap style and upright), and the heights above the floor: drawing defaults. No HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The body’s keep-off margins, and the coverplate’s (15 mm): illustrative.', dims: ['lap', 'round'] },
    { text: 'The body (the steel dreadnought’s outline), the coverplate (Ø 270, its hole pattern), the cone’s position, the ports, the scale and the neck joint — drawing defaults; only the 9.5 in cone is sourced.', dims: [] },
    { text: 'The 20–45 cm start is the lesson’s teaching trial; the 20 cm start reads Shure’s “8 in from the sound hole” guitar row as “from the cone’s center”.', dims: [] },
    { text: 'The clip’s capsule height and reach, the mic sizes, the wedge and the band’s positions — drawing defaults.', dims: [] },
  ],
  live: { wedges: C03_WEDGES },
  accuracyDetail: ACCURACY(RESO, 'one typical single-cone body, lap style or upright'),
  copy: C03_COPY,
};
