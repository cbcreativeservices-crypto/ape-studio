/**
 * C05b MANDOLIN — the lesson's pages as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Mandolin-Miking-Technique.txt, "L<n>" in
 * COMMENTS only) with the fixes MD-01 … applied (CORRECTIONS_LOG.md).
 * Starting-points voice; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupTask, Symptom } from '../../engine/model/types.ts';
import { ACCURACY, brandReason, clearReason, contextChecks, DOC_REASON, hearingCheck, hearingDiag, LOUD_REASON, micChecks, POWER_REASON, practiceChecks, setupOrder, sharedSymptoms, STRINGS_PREDICT, twoMicChecks } from '../shared/guitars/stringsContent.ts';
import { C05B_MODEL, C05B_WEDGES, C05B_ZONES } from './geometry.ts';
import { C05B_COPY, MANDO } from './copy.ts';

const P = 'md';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the mandolin',
    goal: 'Get to know the mandolin — A-style and F-style, oval hole and f-holes: what it is, where you meet it, its job in the music, and its parts, before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'Eight strings in four pairs drive a floating bridge on an arched top. The outline (A or F) and the opening (oval or f-holes) are separate things — name both.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a pluck becomes sound — the paired strings, the floating bridge, the top and the air in the body — and where the sound leaves.',
    credit: { scenarios: [`${P}.snd.1`, `${P}.snd.2`, `${P}.snd.3`], interactive: 'soundPath', note: 'Step through the pluck to the end (or play it once), and answer the three checks.' },
    takeaway: 'The top, driven through the floating bridge, sends out most of the sound, and the air in the body breathes through the opening. Oval-hole and f-hole mandolins often sound different, but the opening alone guarantees nothing.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know the space around a mandolin player: the picking arc, the short neck, their voice and their movement. Then see a bluegrass stage and a studio, and what to do before you place any mic.',
    credit: { scenarios: [`${P}.set.1`, `${P}.set.2`, `${P}.set.3`], note: 'Answer the three checks.' },
    takeaway: 'Keep every mic and stand out of the picking arc and away from the fretting hand; a small instrument turns as the player moves. The bridge and the scroll are not mounting points. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the mandolin by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: [`${P}.mic.1`, `${P}.mic.2`, `${P}.mic.3`, `${P}.mic.4`, `${P}.rec.1`], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'An omni suits a quiet room that sounds good; a cardioid picks up less of the room and the band; a clip-on moves with the player, but the clip must fit the depth of the body. A mic’s maximum SPL is not a hearing limit.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — aimed where the neck meets the body — then move the mic and see what changes.',
    credit: { scenarios: [`${P}.place.1`, `${P}.place.2`, `${P}.place.3`, `${P}.rec.2`], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin. On a small instrument a small move changes a lot: record the exact position, and keep clear of the picking arc.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the floor wedge — and know when a close mic, a shared mic, a clip or a pickup suits the stage.',
    credit: { scenarios: [`${P}.ctx.1`, `${P}.ctx.2`, `${P}.ctx.studio`, `${P}.rec.3`], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Know your mic’s actual pattern, and aim its rejection at the wedge. Close mics give you more level before feedback starts; wedges and overlapping mics color the sound. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why two mics on a small instrument can sound thin together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: [`${P}.two.1`, `${P}.two.2`, `${P}.two.3`, `${P}.two.4`], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics hear the mandolin at different times, so their sum shows comb notches. Flipping polarity turns the signal upside down; it does not remove a delay. A small instrument does not need a wide stereo sound.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — position, aim, the opening, the player’s movement, gain and polarity — before reaching for EQ.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mandolin mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second mic.',
    credit: { scenarios: [`${P}.prac.order`, `${P}.prac.gain`, `${P}.prac.setup1`, `${P}.prac.setup2`, `${P}.prac.3`, `${P}.mix.1`, `${P}.mix.2`, `${P}.mix.3`], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real mandolin.' },
    takeaway: 'To pass, choose a balanced, repeatable position, check power, check the level on the strongest chops, check any pair in mono, and keep everything off the bridge, scroll and finish. Choosing by brand does not pass.',
  },
};

const scenarios: MikingScenario[] = [
  {
    id: `${P}.snd.1`,
    page: 'sound',
    prompt: 'Which part sends out most of a mandolin’s sound?',
    options: ['The carved top, driven through the floating bridge', 'The paired strings, straight out into the whole room', 'The scroll and the points on the body’s edge'],
    correct: 'The carved top, driven through the floating bridge',
    explain: 'The strings press a floating bridge onto the top; the bridge drives the top, and the top and the air in the body radiate the sound.',
    why: {
      'The paired strings, straight out into the whole room': 'Two strings per note still move little air. They drive the bridge and the top.',
      'The scroll and the points on the body’s edge': 'They are decoration on the body’s edge. The top sends out most of the sound.',
    },
  },
  {
    id: `${P}.snd.2`,
    page: 'sound',
    prompt: 'An open string is plucked exactly at its middle. Which of its shapes can that pluck set moving?',
    options: ['Only the odd ones; the even shapes stay silent', 'All of them equally, because the whole string moves', 'Only the even ones; the odd shapes stay silent'],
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
    prompt: 'Is every f-hole mandolin brighter than every oval-hole one?',
    options: ['Yes: the f-holes are what make a mandolin bright', 'No: it is a design tendency, not a guarantee', 'Yes, as long as both mandolins are F-style'],
    correct: 'No: it is a design tendency, not a guarantee',
    explain: 'F-hole mandolins often lean toward treble attack and chop, oval-hole ones toward a rounder, more vocal sound — tendencies, not rules. Listen to the actual instrument.',
    why: {
      'Yes: the f-holes are what make a mandolin bright': 'It is a tendency, and instruments vary. Listen before deciding.',
      'Yes, as long as both mandolins are F-style': 'F-style names the outline; the opening is a separate thing. Neither one guarantees a certain sound.',
    },
  },
  hearingCheck(P, MANDO),
  {
    id: `${P}.set.2`,
    page: 'setting',
    prompt: 'Where may a clip go on a mandolin?',
    options: ['On the scroll, since it sticks out well clear of the body', 'On the bridge, so the mic moves with the strings', 'Only where its instructions allow, with the owner’s OK'],
    correct: 'Only where its instructions allow, with the owner’s OK',
    explain: 'Never clip to the fragile scroll, the movable bridge or an f-hole’s edge. Do not grip the vibrating top unless the mount’s instructions permit it, and clip anywhere only with the owner’s OK.',
    why: {
      'On the scroll, since it sticks out well clear of the body': 'The scroll is fragile carved wood, not mounting hardware.',
      'On the bridge, so the mic moves with the strings': 'The bridge floats and drives the top: a clip there damps and moves it.',
    },
  },
  {
    id: `${P}.set.3`,
    page: 'setting',
    prompt: 'A bluegrass band shares one mic at the front of the stage. What does that need?',
    options: ['Nothing more than one good mic and a loud PA', 'Planned moves, quiet monitors and a suitable room', 'A clip on each instrument as well as the front mic'],
    correct: 'Planned moves, quiet monitors and a suitable room',
    explain: 'Players step in for solos and back for balance. A shared mic works when the moves are planned, the monitors are quiet and the room suits it. It is a technique for the whole band.',
    why: {
      'Nothing more than one good mic and a loud PA': 'A loud PA and loud monitors make a shared mic hard to use. How well it works depends on the players and the room.',
      'A clip on each instrument as well as the front mic': 'That is a different approach — close miking — not the shared mic.',
    },
  },
  {
    id: `${P}.rec.1`,
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic pointed straight into the opening from close up tends to hear what?',
    options: ['The whole instrument in a perfect, even balance', 'One local resonance, sometimes boomy or uneven', 'Only the pick, and none of the body'],
    correct: 'One local resonance, sometimes boomy or uneven',
    explain: 'The body’s air breathes through the opening; close and straight in, a mic can favor one resonance. Treat that spot as something to try later, not as the place to begin.',
    why: {
      'The whole instrument in a perfect, even balance': 'A mic close to one opening hears a small, uneven part, not the whole instrument.',
      'Only the pick, and none of the body': 'Near the opening the body dominates, not the pick.',
    },
  },
  {
    id: `${P}.mic.1`,
    page: 'microphone',
    prompt: 'When does an omni near the neck junction make sense on a mandolin?',
    options: ['Very close, for the most bass from proximity', 'On a loud stage, to keep all of the wedges out of it', 'In a quiet, favorable room where its sound is welcome'],
    correct: 'In a quiet, favorable room where its sound is welcome',
    explain: 'An omni hears all around: a natural view of the mandolin and the room. Choose it because the room is good, not to fight spill.',
    why: {
      'On a loud stage, to keep all of the wedges out of it': 'An omni rejects nothing: on a loud stage it hears the wedges too.',
      'Very close, for the most bass from proximity': 'Proximity effect belongs to directional mics; an omni shows little of it.',
    },
  },
  ...micChecks(P, MANDO),
  {
    id: `${P}.place.1`,
    page: 'placement',
    prompt: 'The chop sounds harsh and all pick. What is a good first move?',
    options: ['Move closer in to the bridge to catch more of the chop', 'Shift toward the neck junction, or add a little distance', 'Cut the treble hard until the chop softens'],
    correct: 'Shift toward the neck junction, or add a little distance',
    explain: 'A mic close to the pick and the bridge magnifies the transient (the sharp start of the note). Moving toward the neck junction, or back a little, softens it.',
    why: {
      'Move closer in to the bridge to catch more of the chop': 'That adds more of the harsh pick.',
      'Cut the treble hard until the chop softens': 'EQ cannot fully fix a mic that hears only one small part. Move the mic first.',
    },
  },
  {
    id: `${P}.place.2`,
    page: 'placement',
    prompt: 'Why record the exact capsule position on a mandolin?',
    options: ['It is required before a mic is allowed to be switched on', 'The mandolin will not sound right a second time', 'Small moves change a small instrument’s balance a lot'],
    correct: 'Small moves change a small instrument’s balance a lot',
    explain: 'On a small body, moving a few centimeters changes a lot of what the mic hears. Record the distance, aim, pattern and posture so a good position can be found again.',
    why: {
      'It is required before a mic is allowed to be switched on': 'It is not a rule for switching on; it is how you repeat a good result.',
      'The mandolin will not sound right a second time': 'It will — if you can find the same position again. That is why you record it.',
    },
  },
  {
    id: `${P}.place.3`,
    page: 'placement',
    prompt: 'A starting point says 30–40 cm, aimed at where the neck meets the body. Your readout says 35 cm out from the sound hole. Is your mic at that starting point?',
    options: ['Yes: 35 cm falls inside the 30 to 40 cm range', 'Not necessarily: the range is read from the neck junction', 'Yes, as long as the mic is facing the mandolin’s top'],
    correct: 'Not necessarily: the range is read from the neck junction',
    explain: 'A distance means something only with its reference point. The junction and the hole are different places, so the same number puts the mic somewhere else.',
    why: {
      'Yes: 35 cm falls inside the 30 to 40 cm range': 'Same number, different point. The range is read from the neck junction.',
      'Yes, as long as the mic is facing the mandolin’s top': 'Aim is a separate check. The distance is read from the named point.',
    },
  },
  {
    id: `${P}.rec.2`,
    page: 'placement',
    prompt: 'FROM EARLIER · What must a stand mic and its boom stay out of, around a mandolin player?',
    options: ['The front of the mandolin, so the audience can see it', 'The space by the player’s feet, which is kept for the DI', 'The player’s picking arc, fretting hand and room to turn'],
    correct: 'The player’s picking arc, fretting hand and room to turn',
    explain: 'The pick sweeps over the top, the fretting hand moves on the short neck, and a small instrument turns as the player moves. Never obstruct them.',
    why: {
      'The front of the mandolin, so the audience can see it': 'In front is usually where the mic goes. The player’s space is what to protect.',
      'The space by the player’s feet, which is kept for the DI': 'Cables need a route, but first keep the mic clear of the player’s hands, and leave the player room to turn.',
    },
  },
  ...contextChecks(P, MANDO),
  {
    id: `${P}.ctx.studio`,
    page: 'context',
    prompt: 'You are recording a mandolin in a studio. When is a cardioid a better choice than an omni?',
    options: ['Whenever the mandolin is an F-style instrument', 'When reflections or other players intrude', 'When the room is quiet and sounds good'],
    correct: 'When reflections or other players intrude',
    explain: 'A cardioid gives more isolation when room sound or nearby players intrude; an omni suits a quiet room that sounds good.',
    why: {
      'Whenever the mandolin is an F-style instrument': 'The style does not decide it; the room and the spill do.',
      'When the room is quiet and sounds good': 'That is where an omni shines. A cardioid helps when the room intrudes.',
    },
  },
  {
    id: `${P}.rec.3`,
    page: 'context',
    prompt: 'FROM EARLIER · The player keeps a note going by picking it fast. What is that called?',
    options: ['Chop — the offbeat chords of the rhythm', 'Sustain — the string just ringing on alone', 'Tremolo — rapid picking of one note'],
    correct: 'Tremolo — rapid picking of one note',
    explain: 'Tremolo is rapid repeated picking. Set preamp gain on the strongest chops and tremolo accents, leaving headroom.',
    why: {
      'Chop — the offbeat chords of the rhythm': 'Chop is the percussive offbeat chord; tremolo is the rapid picking of one note.',
      'Sustain — the string just ringing on alone': 'A mandolin’s notes decay fast; tremolo keeps them going.',
    },
  },
  ...twoMicChecks(P, MANDO),
  ...practiceChecks(P, MANDO, {
    quote: '30–40 cm, aimed where the neck meets the body',
    right: 'The neck junction, not the opening or the bridge',
    wrong1: 'The opening, since that is the loudest place',
    wrong2: 'The back of the body, measured through it',
    explain: 'Always measure from the part the starting point names. The same distance from the neck junction, the opening or the bridge puts the mic in three different places.',
  }),
];

const symptoms: Symptom[] = [
  {
    id: `${P}.sym.harsh`,
    observation: 'The chop is harsh or all pick',
    firstChecks: 'Is the mic too close to the pick and bridge? Shift toward the neck-junction blend or increase distance.',
    options: ['Move closer to the bridge to catch the chop', 'Cut the treble hard until the chop is soft', 'Shift toward the neck junction, or add distance'],
    correct: 'Shift toward the neck junction, or add distance',
    explain: 'A mic close to the pick exaggerates its sharp attack. Moving toward the neck junction, or back a little, softens it.',
    why: {
      'Move closer to the bridge to catch the chop': 'Closer to the pick is harsher still.',
      'Cut the treble hard until the chop is soft': 'EQ dulls the whole mandolin; move first.',
    },
  },
  {
    id: `${P}.sym.boom`,
    observation: 'One body note booms',
    firstChecks: 'Is the capsule aimed straight into an opening? Move off it or back slightly; compare in context.',
    options: ['Boost the treble until the boom is masked by it', 'Move closer to the opening to hear it clearly', 'Move off the opening, or back a little, and compare'],
    correct: 'Move off the opening, or back a little, and compare',
    explain: 'A mic aimed straight into an opening favors one resonance. Move it off the opening, then judge the sound in the mix.',
    why: {
      'Boost the treble until the boom is masked by it': 'EQ hides it without fixing it. Move first.',
      'Move closer to the opening to hear it clearly': 'Closer makes that one resonance stronger still.',
    },
  },
  {
    id: `${P}.sym.thin`,
    observation: 'The notes seem thin',
    firstChecks: 'Is the mic mainly hearing strings or a very small region? Include more of the top and body; check the low courses (string pairs).',
    options: ['Turn the channel up until the notes sound fuller', 'Include more of the top and body; check the low notes', 'Add a second mic aimed at the strings near the nut'],
    correct: 'Include more of the top and body; check the low notes',
    explain: 'A mic that hears only the strings or one small spot misses the body. Move it so it hears more of the body.',
    why: {
      'Turn the channel up until the notes sound fuller': 'Louder only seems fuller: the balance comes from where the mic is.',
      'Add a second mic aimed at the strings near the nut': 'That adds more string sound. Fix where the first mic sits before you add another.',
    },
  },
  ...sharedSymptoms(P, MANDO),
];

const setupTasks: SetupTask[] = [
  {
    id: `${P}.prac.setup1`,
    page: 'practice',
    brief: 'BRIEF 1 · A bluegrass band on a stage with floor wedges. The mandolin gets its own channel; phantom power is available.',
    setups: [
      { id: 'a', label: 'Small cardioid condenser, close in, aimed at the neck junction, its rear facing the wedge', ok: true, power: 'phantom', feedback: 'A suggested target, with the mic close for more gain and its rejection toward the wedge.' },
      { id: 'b', label: 'Instrument dynamic aimed at the neck junction, clear of the picking arc', ok: true, power: 'none', feedback: 'A sturdy mic for close work, aimed at a suggested point.' },
      { id: 'c', label: 'Clip-on mini on a clip that fits this body’s depth, between the neck junction and the opening', ok: true, power: 'phantom', feedback: 'A suggested starting point that moves with the player — with the owner’s OK.' },
      { id: 'd', label: 'Clip the mini to the scroll, aimed back at the f-holes', ok: false, power: 'phantom', feedback: 'The scroll is fragile carved wood, not a mount.' },
      { id: 'e', label: 'Small omni 1 m out front, to hear the whole band’s blend', ok: false, power: 'phantom', feedback: 'On a stage with wedges an omni that far out hears more wedge and band than mandolin.' },
    ],
    reasons: [DOC_REASON, clearReason('the picking arc, the fretting hand and the player’s room to turn'), POWER_REASON, { id: 'r.null', label: 'Aiming the mic’s rejection toward the wedge helps against feedback', role: 'optional', feedback: 'A fair reason for a live show — though no position alone prevents feedback.' }, brandReason(MANDO), LOUD_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point measured from the point it names, clearance from the player, and power that matches the mic.',
  },
  {
    id: `${P}.prac.setup2`,
    page: 'practice',
    brief: 'BRIEF 2 · A quiet studio, a tremolo melody on an A-style mandolin. The only spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Instrument dynamic 30–40 cm out, aimed at the neck junction', ok: true, power: 'none', feedback: 'A suggested starting point; a dynamic needs no phantom.' },
      { id: 'b', label: 'Instrument dynamic about 20 cm from the oval hole, a little off it', ok: true, power: 'none', feedback: 'A suggested starting point; it needs no phantom. Listen for boom.' },
      { id: 'c', label: 'Small omni condenser at the neck junction', ok: false, power: 'phantom', feedback: 'A fair idea in a good room — but this input has no phantom power.' },
      { id: 'd', label: 'Clip-on mini between the neck junction and the oval hole', ok: false, power: 'phantom', feedback: 'This miniature condenser needs phantom power, which this input does not have.' },
      { id: 'e', label: 'Instrument dynamic 2 cm into the oval hole', ok: false, power: 'none', feedback: 'Do not push a mic into an opening: it favors one resonance and can harm the instrument. Only a mount made for that goes inside, with the owner’s OK.' },
    ],
    reasons: [DOC_REASON, clearReason('the picking arc, the fretting hand and the player’s room to turn'), POWER_REASON, { id: 'r.record', label: 'I will note the exact position so I can find it again', role: 'optional', feedback: 'A fair reason on a small instrument.' }, brandReason(MANDO), LOUD_REASON],
    explain: 'Two positions pass. What counts is the reasoning: a sensible starting point, clear of the player, and a mic that works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: what moves most of the air when a mandolin is plucked?', options: ['The paired strings', 'The top, driven by the bridge', 'The scroll'], after: 'Now go EVENT by EVENT through the pluck (or PLAY ONCE) and watch what each event drives.' },
  placement: { prompt: 'Predict: you move the mic from the neck junction toward the bridge and top. What changes?', options: ['More chop and definition', 'More of the room', 'It depends on this mandolin'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  ...STRINGS_PREDICT,
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'How are a mandolin’s eight strings arranged?',
    options: ['As eight single strings, all tuned differently', 'In four pairs, each pair played as one note', 'In two groups of four, one for each hand'],
    correct: 'In four pairs, each pair played as one note',
    explain: 'Eight strings in four courses: each pair is tuned together and played as one note.',
    why: {
      'As eight single strings, all tuned differently': 'They are paired: two strings per note.',
      'In two groups of four, one for each hand': 'All are picked by one hand and fretted by the other, in pairs.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What do “A-style” and “F-style” describe?',
    options: ['The kind of strings fitted, steel or nylon', 'The tuning: one is pitched an octave above the other', 'The body’s outline — the opening is a separate thing'],
    correct: 'The body’s outline — the opening is a separate thing',
    explain: 'A-style is a teardrop outline; F-style adds a scroll and points. The opening — oval or f-holes — is named separately.',
    why: {
      'The kind of strings fitted, steel or nylon': 'Both styles use steel strings; the letters name the outline.',
      'The tuning: one is pitched an octave above the other': 'They are tuned alike; the letters name the outline.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A string is plucked exactly at its middle. Which of its vibration shapes does the pluck drive?',
    options: ['All of its shapes, each one just as hard', 'Only the even ones — the odd ones stay silent', 'Only the odd ones — the even ones stay silent'],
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
    prompt: 'Where does most of a mandolin’s sound come from?',
    options: ['The strings themselves, moving the air directly', 'The carved top, driven through the floating bridge', 'The tailpiece, ringing at the end of the body'],
    correct: 'The carved top, driven through the floating bridge',
    explain: 'The bridge drives the top; the top and the air in the body radiate the sound.',
    why: {
      'The strings themselves, moving the air directly': 'Strings move little air on their own.',
      'The tailpiece, ringing at the end of the body': 'The tailpiece anchors the strings; it radiates little.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'What must a stand mic stay out of, around a mandolin player?',
    options: ['The front of the mandolin, so the audience can see it clearly', 'The player’s picking arc, fretting hand and room to turn', 'The space behind the player, where the cables run'],
    correct: 'The player’s picking arc, fretting hand and room to turn',
    explain: 'The pick sweeps over the top, the fretting hand moves on the neck, and the instrument turns as the player moves.',
    why: {
      'The front of the mandolin, so the audience can see it clearly': 'In front is usually where the mic goes. The player’s space is what to keep clear.',
      'The space behind the player, where the cables run': 'Cables need a route, but the mic must stay clear of the player’s hands and of the room the player needs to turn.',
    },
  },
  hearingDiag(MANDO),
];

export const C05B_LESSON: Lesson = {
  id: 'C05B',
  labId: 'strings',
  title: 'Mandolin',
  subtitle: 'A-style or F-style — the neck junction, the opening, or a clip',
  noun: { one: 'mandolin', many: 'mandolins' },
  model: C05B_MODEL,
  micTypeIds: ['sdcCard', 'instDynCard', 'clipCond'],
  zones: C05B_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [setupOrder(P, MANDO, 'Have the player stop; aim the mic at the neck junction; check the picking arc and the player’s room to turn')],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A small, bright string instrument with eight steel strings in four pairs over an arched top, most often carved. A floating bridge, held down only by the strings, drives the top. A-style bodies are teardrops, often with an oval hole; F-style bodies have a scroll and points, often with f-holes.', src: 'EASTMAN' },
    { title: 'WHERE YOU MEET IT', text: 'Bluegrass, folk, country and classical music, on stage — often around a shared mic — and in the studio.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Percussive offbeat chords (the chop), tremolo melodies and fast single-note leads. Ask the player which ones they will play, and at what level.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'This lab draws a mandolin about 66 cm (26 in) long, 26 cm (10 in) across the body and about 4.5 cm (1.8 in) deep. These are the sizes of the drawing; real mandolins vary.', src: 'MET-A4' },
  ],
  sound: {
    stages: [
      { title: 'The pick pulls a pair', text: 'A pick pulls a PAIR of strings aside and lets them go — or picks them fast, again and again, in tremolo. That release is where the ATTACK begins.' },
      { title: 'The strings swing', text: 'Released, the pair swings between its two still ends — the floating bridge and the nut (or a fret). The drawing shows its lowest shape, one long curve, with the movement many times larger than it really is.' },
      { title: 'The bridge drives the top', text: 'The strings press a floating bridge onto the carved top. Each swing rocks the bridge and drives the top.' },
      { title: 'Sound leaves', text: 'Sound leaves from the top and through the opening — an oval hole or two f-holes — where the air in the small body breathes. The ring that follows, brief on a mandolin, is the BODY of the sound.' },
    ],
    attack: 'The start of the note: the pick on a pair of strings — the chop’s crack. Near the bridge and the pick a mic hears more of it.',
    body: 'The ring: the top and the air in the body keep sounding for a moment. Toward the opening a mic hears more body resonance, but it can sound uneven if the mic is too close. Both are tendencies; mandolins vary.',
    head: { diameterMm: 70, rods: 0, label: 'the opening', strikeSrc: 'LESSON' },
  },
  setting: {
    items: [
      { id: 'player', label: 'the player and the mandolin', short: 'PLAYER', note: 'Standing, the mandolin on a strap, the short neck to the player’s left; the pick sweeps over the top and the instrument turns as they move.', prov: { kind: 'illustrative', reason: 'a typical standing posture' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'vocal', label: 'the vocal mic (a singing player)', short: 'VOCAL MIC', note: 'Above the mandolin, in front of the mouth. The voice reaches the mandolin mic, and the mandolin reaches the vocal mic, so plan for both.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SPILL', scene: 'kit' },
      { id: 'shared', label: 'a shared band mic', short: 'SHARED MIC', note: 'A bluegrass band may share a front mic, with players stepping in for solos. It takes planned moves, quiet monitors and a room that suits it.', prov: { kind: 'illustrative', reason: 'a typical bluegrass stage' }, tag: 'ENSEMBLE', scene: 'stage' },
      { id: 'wedge', label: 'the player’s floor wedge (monitor)', short: 'WEDGE', note: 'In front of the player, facing back. Wedges and overlapping mics can color the sound and cut isolation.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'band', label: 'the band: bass and drums', short: 'BAND', note: 'Upstage; in a bluegrass band the banjo and guitar are close neighbors too.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL', scene: 'stage', planIds: ['bassAmp', 'kit'] },
      { id: 'pa', label: 'the PA', short: 'PA', note: 'At the front corners, facing the audience.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FEEDBACK', scene: 'stage', planIds: ['paL', 'paR'] },
      { id: 'audience', label: 'the audience', short: 'AUDIENCE', note: 'Beyond the stage edge.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a quiet, favorable studio room an omni can present the mandolin naturally; in a busy one, a cardioid isolates it.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: a wedge in front, the band around the player, the PA facing out — or a shared mic. A close directional mic, a clip or a pickup gives control.',
    studio: 'STUDIO: no wedges, time to try many placements, and a room that can be part of the sound. Stop the player before each move.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic setup for a given mandolin, player and room, describe an alternative position, and explain what would justify a second mic. With a real mandolin and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'mando', label: 'Mandolin (style, opening)', kind: 'text' },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser', 'dynamic', 'clip-on mini', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, aim, pattern and posture', kind: 'text' },
      { id: 'notes', label: 'What you heard — chop, tremolo, leads (in words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The player’s standing posture and reach, and the strap height: drawing defaults. No HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The top’s, the strings’ and the bridge’s keep-off margins: illustrative.', dims: ['a', 'f'] },
    { text: 'The scale (350), the body length (350), the depth (45), the neck joint (190 mm from the bridge), the openings and the outline’s stations — drawing defaults; only the overall length and width are museum mandolins’.', dims: [] },
    { text: 'The 30–40 cm junction start reads DPA’s two-omni “distance” as a one-mic distance; the 20 cm opening start is the guide’s guitar row, which lists the mandolin.', dims: [] },
    { text: 'The clip’s capsule height and reach, the mic sizes, the wedge, the shared mic and the band’s positions — drawing defaults.', dims: [] },
  ],
  live: { wedges: C05B_WEDGES },
  accuracyDetail: ACCURACY(MANDO, 'an A-style and an F-style mandolin drawn at typical sizes'),
  copy: C05B_COPY,
};
