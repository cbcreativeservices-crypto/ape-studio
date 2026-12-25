/**
 * C09b VIOLA — the lesson's pages as DATA (blueprint §7). The words come
 * from the owner's lesson (docs/labs/miking/source_text/Viola-Miking-
 * Technique.txt, cited "L<n>" in COMMENTS only) with the fixes logged in
 * docs/labs/miking/CORRECTIONS_LOG.md (VA-01 … VA-04) applied — among them
 * the hearing line the lesson did not have (VA-03).
 *
 * OWNER RULING 2026-10-04 — suggested starting points, never dogma; no
 * source, brand or model in learner text; no badges. The 0.5–1.2 m stand
 * distance is the lesson's own audition range (L75): a modest suggestion.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, clearReason, docReason, feedbackSymptom, gainCheck, hearingCheck, hearingDiag, hollowSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, type Words } from '../shared/bowed/bowedItems.ts';
import { STANDING, VIOLA_MODEL } from './geometry.ts';
import { VIOLA_ZONES } from './model.ts';
import { VIOLA_COPY } from './copy.ts';

const W: Words = { noun: 'viola', player: 'violist', moving: 'the bow’s sweep and the bow arm' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the viola',
    goal: 'Get to know the viola — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The viola is held like a violin, but it is larger and sounds lower. The bow drives the strings, and the bridge carries their vibration into the body. Violas vary in size and tone more than violins do.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a bowed string becomes sound — the bow’s grip and slip, the rocking bridge, the top and back — and where the sound leaves the viola.',
    credit: { scenarios: ['va.snd.1', 'va.snd.2', 'va.snd.3'], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'At a distance the ear hears body, strings and room blended; a mic very close to one part hears mostly that part. That is the trade-off of close miking the viola. These are tendencies, and violas vary.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the viola sits under the chin, where the bow and the bow arm sweep, and where the neighbors sit in a quartet. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['va.set.1', 'va.set.2', 'va.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The bow and the bow arm sweep out to the player’s right, and the player’s head is at the chin rest. In a group, the violas often sit between the violins and the cellos. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the viola by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['va.mic.1', 'va.mic.2', 'va.mic.3', 'va.mic.4', 'va.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A stand mic hears the whole viola, blended. A compact cardioid aimed at one area colors the sound on purpose. A miniature on a clip or holder moves with the viola. Each has its own trade-off.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — in front of the player and a little above, aimed broadly at the bridge and top, clear of the bow — then move the mic and see what changes.',
    credit: { scenarios: ['va.place.1', 'va.place.2', 'va.place.3', 'va.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, not a rule. It is measured from a named part, the bridge. The stand distance is only a suggestion too. Move one variable at a time, play the lowest and highest strings, and keep the mic clear of the bow.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do, and where a supercardioid rejects sound best.',
    credit: { scenarios: ['va.ctx.1', 'va.ctx.2', 'va.ctx.studio', 'va.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A supercardioid has a rear lobe: a wedge straight behind it is not automatically the best place. A closer mic makes the viola louder compared with the stage sound, but check that its tone is still right. Every system has a feedback limit.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why two mics on one viola can sound thin together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: ['va.two.1', 'va.two.2', 'va.two.3', 'va.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics at different distances hear the viola at different times: some frequencies cancel in the sum. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Reposition before you EQ: the angle, the distance, the filter, the room and the mount come first.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one viola mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second mic.',
    credit: { scenarios: ['va.prac.order', 'va.prac.gain', 'va.prac.setup1', 'va.prac.setup2', 'va.prac.3', 'va.mix.1', 'va.mix.2', 'va.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real viola.' },
    takeaway: 'To pass, keep safe clearance from the bow, the arm and the head, check power and level correctly, give a reason for the mic’s pattern, and explain polarity versus delay correctly. More than one setup can pass.',
  },
};

/*
 * THE CHECKS. Lesson lines in comments only: va.snd.* L6 · va.set.* L7, L65
 * (hearing added, VA-03) · va.mic.* L9, L26, L33 · va.place.* L9, L26,
 * L33 · va.ctx.* L32 · va.two.* L30 · va.prac.* / va.mix.* L28-L35, L65-L71.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'va.snd.1',
    page: 'sound',
    prompt: 'Why does a capsule very close to one part of the viola give a different sound from a mic farther away?',
    options: ['Close, it hears only the strings, because the body itself makes no sound', 'Far away, the viola’s low notes do not reach a mic at all', 'Close, it hears one region; at a distance, body, strings and room blend'],
    correct: 'Close, it hears one region; at a distance, body, strings and room blend',
    explain: 'Each part of the viola sends out sound differently. Close miking is a practical compromise: you get less spill, but you hear mostly one part instead of the blended sound heard at a distance.',
    why: {
      'Close, it hears only the strings, because the body itself makes no sound': 'The body radiates most of the sound; close up, the mic hears whichever region it faces.',
      'Far away, the viola’s low notes do not reach a mic at all': 'Low notes travel well; at a distance they blend with the room.',
    },
  },
  {
    id: 'va.snd.2',
    page: 'sound',
    prompt: 'How does a bow keep a viola note sounding?',
    options: ['It strikes the string again and again, faster than the eye can follow', 'It presses the string down onto the fingerboard to start the note', 'It grips and drags the string, then lets it slip back — every cycle'],
    correct: 'It grips and drags the string, then lets it slip back — every cycle',
    explain: 'Rosin on the hair grips the string and drags it; when the string’s pull wins, it slips back and is caught again — once every vibration, for as long as the bow moves.',
    why: {
      'It strikes the string again and again, faster than the eye can follow': 'A bow never strikes: it grips and lets go.',
      'It presses the string down onto the fingerboard to start the note': 'The left hand’s fingers choose the note; the bow sets the string vibrating.',
    },
  },
  {
    id: 'va.snd.3',
    page: 'sound',
    prompt: 'What does the bridge do with the strings’ vibration?',
    options: ['It stops the vibration, so the string only sounds between the bridge and the nut', 'It sends it down the neck to the scroll, which radiates it', 'It rocks and drives the top, and the soundpost passes the motion to the back'],
    correct: 'It rocks and drives the top, and the soundpost passes the motion to the back',
    explain: 'The strings rock the bridge; one foot drives the top in and out, and the other stands over the soundpost, which passes the motion to the back.',
    why: {
      'It stops the vibration, so the string only sounds between the bridge and the nut': 'The vibrating part of the string ends at the bridge, but the bridge passes the vibration into the body. That is how the viola sounds.',
      'It sends it down the neck to the scroll, which radiates it': 'The scroll radiates little; the top and back do the work.',
    },
  },
  hearingCheck('va.set.1', W),
  {
    id: 'va.set.2',
    page: 'setting',
    prompt: 'Before placing a mic, what do you ask the violist to play?',
    options: ['One loud open string, held long, to set the gain', 'Nothing: a starting point does not depend on the music or the player', 'The low C and high A, soft and strong bowing, and any pizzicato'],
    correct: 'The low C and high A, soft and strong bowing, and any pizzicato',
    explain: 'The extremes show what a mic position does: the body of the C string, the detail of the A string, the bow noise in quiet playing and the level of the loudest passage. Note the player’s sway, the chin and shoulder rests, and the neighbors.',
    why: {
      'One loud open string, held long, to set the gain': 'One note shows neither the C string’s body nor the bow noise in quiet playing.',
      'Nothing: a starting point does not depend on the music or the player': 'A starting point is where to begin; the music decides where you end up.',
    },
  },
  {
    id: 'va.set.3',
    page: 'setting',
    prompt: 'What must a viola mic, its stand and its cable stay clear of?',
    options: ['The music stand, so the player can see the part and the conductor', 'The bow’s full arc, the bow arm and the player’s head', 'The front of the viola, so the audience can see it clearly'],
    correct: 'The bow’s full arc, the bow arm and the player’s head',
    explain: 'Clearance comes first. Keep the mic, stand and cable clear of both ends of the bow, the bow arm at full stretch, and the player’s head at the chin rest. Secure stands and route cables away from the feet and the bow.',
    why: {
      'The music stand, so the player can see the part and the conductor': 'Sight lines matter, but safety is about what moves.',
      'The front of the viola, so the audience can see it clearly': 'In front is where a stand mic usually goes. The gear must stay clear of whatever moves.',
    },
  },
  {
    id: 'va.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic farther from the viola tends to hear…',
    options: ['Only the bow noise, with the body filtered out', 'More of the blended instrument and the room', 'The f-holes, and nothing from the top or back'],
    correct: 'More of the blended instrument and the room',
    explain: 'At a distance, the parts of the viola blend with the room; close up, one region dominates. This is a tendency, so check it by ear.',
    why: {
      'Only the bow noise, with the body filtered out': 'That is closer to what a mic right at the bow hears.',
      'The f-holes, and nothing from the top or back': 'The top and back radiate most of the sound; distance blends all of it.',
    },
  },
  {
    id: 'va.mic.1',
    page: 'microphone',
    prompt: 'A compact cardioid aimed close at one area of the viola can…',
    options: ['Capture the whole viola evenly, from all of its parts at once, like a room mic', 'Bring out that area’s tone, its bow or finger sounds, and some low-end body', 'Remove the room completely from the recording'],
    correct: 'Bring out that area’s tone, its bow or finger sounds, and some low-end body',
    explain: 'Aimed at a chosen area, it emphasizes that area’s sound; up close, proximity effect adds low-frequency weight. You choose that color on purpose; it is not a neutral sound.',
    why: {
      'Capture the whole viola evenly, from all of its parts at once, like a room mic': 'Close and aimed, it favors one area — that is the point of it.',
      'Remove the room completely from the recording': 'A cardioid reduces the room; it does not remove it.',
    },
  },
  {
    id: 'va.mic.2',
    page: 'microphone',
    prompt: 'Why does a miniature on the viola need its aim chosen with care?',
    options: ['It hears the whole room, so the aim makes no difference to the sound', 'It hears only part of the viola, so the aim shapes the sound', 'Its clip turns it into a pickup, which ignores the aim'],
    correct: 'It hears only part of the viola, so the aim shapes the sound',
    explain: 'Mounted close, a narrow-pattern miniature hears one region. It follows the player, but the region it faces decides the color.',
    why: {
      'It hears the whole room, so the aim makes no difference to the sound': 'Close up and directional, it hears mostly one region of the viola.',
      'Its clip turns it into a pickup, which ignores the aim': 'A miniature is still a microphone hearing airborne sound; a pickup senses the viola’s own vibration instead.',
    },
  },
  {
    id: 'va.mic.3',
    page: 'microphone',
    prompt: 'An omni close to the viola, compared with a close cardioid…',
    options: ['Rejects the neighbors better, because it is so close', 'Has no proximity effect, but still hears the neighbors', 'Adds more low end, because omni mics boost the bass when they are close'],
    correct: 'Has no proximity effect, but still hears the neighbors',
    explain: 'An omni has no proximity effect and can blend the room in well, but a close omni still hears nearby players and monitors.',
    why: {
      'Rejects the neighbors better, because it is so close': 'An omni rejects nothing; closeness helps the level, not the rejection.',
      'Adds more low end, because omni mics boost the bass when they are close': 'The close-up bass lift is a directional mic’s proximity effect.',
    },
  },
  {
    id: 'va.mic.4',
    page: 'microphone',
    prompt: 'A clip that fits a violin: can you put it on a viola?',
    options: ['Yes: violin and viola clips are interchangeable', 'No: a viola is too large and too deep to take an instrument clip', 'Only if its maker says it fits that viola — check the body depth'],
    correct: 'Only if its maker says it fits that viola — check the body depth',
    explain: 'Mounts are not interchangeable: use one its maker lists for the viola, check this instrument’s depth, finish, chin and shoulder rests and the bow path — with the player’s consent.',
    why: {
      'Yes: violin and viola clips are interchangeable': 'Some clips fit both; check the maker’s fit for this viola.',
      'No: a viola is too large and too deep to take an instrument clip': 'Clips and holders made for the viola exist; use one that fits.',
    },
  },
  {
    id: 'va.place.1',
    page: 'placement',
    prompt: 'You change the mic’s height, angle and distance at once, and it sounds better. What can you conclude?',
    options: ['The new distance was the improvement, since it changed the most of all', 'The old position was wrong in all three ways', 'Not much: change one variable at a time to learn what helped'],
    correct: 'Not much: change one variable at a time to learn what helped',
    explain: 'Move one variable at a time, replay the same phrase, and compare at matched level — otherwise you cannot tell which change did the work.',
    why: {
      'The new distance was the improvement, since it changed the most of all': 'Without separate tries you cannot tell which change helped.',
      'The old position was wrong in all three ways': 'One change may have done it all; test one at a time.',
    },
  },
  {
    id: 'va.place.2',
    page: 'placement',
    prompt: 'The bow sound is too prominent in a good room. A first move to try?',
    options: ['Cut the high frequencies on the channel first', 'Move the mic closer to the bridge', 'A little more distance, or a different angle'],
    correct: 'A little more distance, or a different angle',
    explain: 'If the room sounds good but the bow is too prominent, try a little more distance or a different angle before you reach for EQ.',
    why: {
      'Cut the high frequencies on the channel first': 'EQ dulls the viola along with the bow. Move the mic first.',
      'Move the mic closer to the bridge': 'Closer to the bridge brings more bow, not less.',
    },
  },
  {
    id: 'va.place.3',
    page: 'placement',
    prompt: 'Where may a mic holder that grips two strings go on a viola?',
    options: ['Across the strings between the bridge and the fingerboard, right where the bow plays them', 'On the bridge itself, gripping its top', 'Between the tailpiece and the bridge — not where the bow plays'],
    correct: 'Between the tailpiece and the bridge — not where the bow plays',
    explain: 'The holder grips two strings behind the bridge, its capsule over or under them. Never clamp it across the part of the strings that the bow plays, and never onto the bridge.',
    why: {
      'Across the strings between the bridge and the fingerboard, right where the bow plays them': 'That is the bowing length: the bow would hit it.',
      'On the bridge itself, gripping its top': 'Never clamp a mic to the bridge: the clamp can dull the sound and damage the instrument.',
    },
  },
  {
    id: 'va.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Before you trust a new viola position, what do you play?',
    options: ['Only the loudest passage, so that the level is safe for the whole show', 'The low C and the high A, quiet and strong, and pizzicato', 'An open A, which shows the whole instrument'],
    correct: 'The low C and the high A, quiet and strong, and pizzicato',
    explain: 'Playing the lowest and highest strings, quiet and loud, shows what a mic position does: the body of the C, the detail of the A, the bow noise in quiet playing and the level of the loudest note.',
    why: {
      'Only the loudest passage, so that the level is safe for the whole show': 'The level is one check; the tone across the range is another.',
      'An open A, which shows the whole instrument': 'An open A tells you about one string only. Play the lowest and the highest string.',
    },
  },
  {
    id: 'va.ctx.1',
    page: 'context',
    prompt: 'On a louder stage, what does moving the viola mic closer do?',
    options: ['Removes the monitors from the mic completely', 'Gives more viola and less stage sound; the tone may change', 'Makes feedback impossible, whatever level the whole system runs at'],
    correct: 'Gives more viola and less stage sound; the tone may change',
    explain: 'A closer mic hears more viola and less spill, and gives you more level before feedback, as long as the closer sound is still good. Every system still has a feedback limit.',
    why: {
      'Removes the monitors from the mic completely': 'Moving closer makes the viola louder compared with the monitors, but the mic still hears them.',
      'Makes feedback impossible, whatever level the whole system runs at': 'Every system has a feedback limit. Moving closer only gives you more level before you reach it.',
    },
  },
  {
    id: 'va.ctx.2',
    page: 'context',
    prompt: 'Where should a wedge sit relative to a supercardioid viola mic?',
    options: ['Straight behind it, on its rear axis, as far from its front as it gets', 'Toward the rear, off to one side — not straight behind', 'Beside it, square to its front (90°)'],
    correct: 'Toward the rear, off to one side — not straight behind',
    explain: 'A supercardioid has a rear pickup lobe: its deepest rejection is off to each side of the rear, not straight behind. Place the mic and the wedges to suit the mic’s actual pattern.',
    why: {
      'Straight behind it, on its rear axis, as far from its front as it gets': 'Straight behind sits in the supercardioid’s small rear lobe.',
      'Beside it, square to its front (90°)': 'At 90° the mic still picks up a fair amount.',
    },
  },
  {
    id: 'va.ctx.studio',
    page: 'context',
    prompt: 'An exposed classical viola in a good room. What do you listen for first?',
    options: ['The bow noise, with the mic as close to the bridge as it will go', 'Each string separately, with a mic for each one', 'The whole viola with a natural room sound, from one stand mic'],
    correct: 'The whole viola with a natural room sound, from one stand mic',
    explain: 'First listen for the whole viola in the room. Then try small changes in height, angle and distance, and listen to the C and A strings each time. A second mic for the room is optional.',
    why: {
      'The bow noise, with the mic as close to the bridge as it will go': 'A mic that close makes the bow noise stand out. Listen for the whole viola first.',
      'Each string separately, with a mic for each one': 'Every mic hears all four strings to some degree; it cannot pick out just one.',
    },
  },
  {
    id: 'va.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · What carries the strings’ vibration into the viola’s body?',
    options: ['The tailpiece, which is fixed to the end of the body', 'The chin rest, which touches the top', 'The bridge, rocking on its feet'],
    correct: 'The bridge, rocking on its feet',
    explain: 'The strings rock the bridge; the bridge drives the top, and the soundpost passes the motion to the back.',
    why: {
      'The tailpiece, which is fixed to the end of the body': 'The tailpiece anchors the strings; the bridge drives the body.',
      'The chin rest, which touches the top': 'The chin rest is for the player; it carries no string vibration.',
    },
  },
  {
    id: 'va.two.1',
    page: 'twoMic',
    prompt: 'Why can two mics on one viola sound hollow together?',
    options: ['The farther mic inverts the sound on its way there, so it cancels', 'They hear each note at different times, so some frequencies cancel', 'Two mics on one source cancel each other’s low end in the sum'],
    correct: 'They hear each note at different times, so some frequencies cancel',
    explain: 'Different arrival times cut a row of notches in the sound, like the teeth of a comb. Move or rebalance a mic first, then check polarity at matched levels.',
    why: {
      'The farther mic inverts the sound on its way there, so it cancels': 'Distance delays a sound; it does not flip its polarity.',
      'Two mics on one source cancel each other’s low end in the sum': 'Some frequencies dip and others add: it depends on the delay and the levels.',
    },
  },
  polarityDelay('va.two.2'),
  matchedLevels('va.two.3'),
  {
    id: 'va.two.4',
    page: 'twoMic',
    prompt: 'Is a second close mic on a solo viola a good default for stereo?',
    options: ['It is: a solo instrument needs two mics to be recorded in stereo', 'It is: one mic per pair of strings', 'No: it is optional, and can cause phase or movement problems'],
    correct: 'No: it is optional, and can cause phase or movement problems',
    explain: 'More than one close mic on a viola is optional. Extra mics can cause phase problems and get in the way as the player moves. A solo viola does not have to be recorded in stereo.',
    why: {
      'It is: a solo instrument needs two mics to be recorded in stereo': 'One good mic is often enough; add a second only for a clear reason.',
      'It is: one mic per pair of strings': 'Each mic hears all four strings, not just the pair nearest to it.',
    },
  },
  gainCheck('va.prac.gain', W),
  {
    id: 'va.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second viola channel?',
    options: ['Two channels give the mix engineer more options to choose from later on', 'The first mic works alone; the pair adds something and holds up in mono', 'The viola needs more level in the mix than one mic can give it'],
    correct: 'The first mic works alone; the pair adds something and holds up in mono',
    explain: 'A second mic adds a different perspective, but also a delay. If the pair loses body, move or rebalance a mic and check polarity, or leave the second mic out.',
    why: {
      'Two channels give the mix engineer more options to choose from later on': 'More channels add spill and the need to check how the mics combine. A second mic should make the sound better.',
      'The viola needs more level in the mix than one mic can give it': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'va.mix.1',
    page: 'practice',
    prompt: 'A starting point says “15–40 cm from the bridge”. Your mic is 20 cm from the scroll. Is it at that starting point?',
    options: ['Not necessarily — measure from the bridge, the part it names', 'Yes: 20 cm falls inside the 15 to 40 cm range', 'Yes, as long as the mic is aimed at the viola and clear of the bow'],
    correct: 'Not necessarily — measure from the bridge, the part it names',
    explain: 'A distance means something only with the part it is measured from. The scroll is half a meter from the bridge.',
    why: {
      'Yes: 20 cm falls inside the 15 to 40 cm range': 'Same number, different part. Measure from the bridge.',
      'Yes, as long as the mic is aimed at the viola and clear of the bow': 'Aim is a separate check; the distance is read from the bridge.',
    },
  },
  nullOnPaper('va.mix.2', 'wedge'),
  removeDelay('va.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'va.sym.bow',
    observation: 'Bow noise masks the note',
    firstChecks: 'The capsule is too close to the bow or the bridge: change the angle, or move outward and up.',
    options: ['Cut the high frequencies on the viola channel first', 'Ask the player to bow more lightly for the whole of the session', 'Change the angle, or move the mic outward and up'],
    correct: 'Change the angle, or move the mic outward and up',
    explain: 'Very close to the bow, the mic overstates it. A little more distance or a different angle blends the note and the bow.',
    why: {
      'Cut the high frequencies on the viola channel first': 'EQ dulls the viola along with the bow. Move the mic first.',
      'Ask the player to bow more lightly for the whole of the session': 'The bowing is the player’s; the mic’s position is yours to change.',
    },
  },
  {
    id: 'va.sym.thin',
    observation: 'The C string sounds thin',
    firstChecks: 'Check the placement and the high-pass filter: reposition before adding bass EQ, and reassess the filter.',
    options: ['Boost the low end on the channel until the C is full', 'Placement and the high-pass filter, before any bass boost', 'Swap to the largest mic you have, for its bigger diaphragm and bass'],
    correct: 'Placement and the high-pass filter, before any bass boost',
    explain: 'A filter set too high or a position far from the body can thin the C. Listen as you set the filter, and make sure it does not take away low end you want to keep.',
    why: {
      'Boost the low end on the channel until the C is full': 'EQ cannot fully restore what a filter removed. Check the filter and the position first.',
      'Swap to the largest mic you have, for its bigger diaphragm and bass': 'Diaphragm size does not decide the lows. Placement and the filter do.',
    },
  },
  {
    id: 'va.sym.boom',
    observation: 'The low mids sound boomy',
    firstChecks: 'A close directional mic or the room: back away or change the angle; compare positions in the room.',
    options: ['Cut all the low end, so that no note can boom at all', 'Back away or change the angle; compare room positions', 'Move the mic right up to an f-hole, where the low end is controlled'],
    correct: 'Back away or change the angle; compare room positions',
    explain: 'A close directional mic lifts the low end (proximity effect), and a room can boost some notes. Move first; a broad cut thins every note.',
    why: {
      'Cut all the low end, so that no note can boom at all': 'A broad cut thins every note to fix a few.',
      'Move the mic right up to an f-hole, where the low end is controlled': 'An f-hole adds low-mid body: it usually makes boom worse.',
    },
  },
  {
    id: 'va.sym.string',
    observation: 'One string is much louder than the others',
    firstChecks: 'The capsule sees a narrow part of the top: broaden the view and replay both extremes.',
    options: ['Cut that string’s frequencies with a narrow EQ', 'Ask the player to avoid that string where possible', 'Move the mic back or re-aim it, then replay C and A'],
    correct: 'Move the mic back or re-aim it, then replay C and A',
    explain: 'Close up, the capsule favors the region it faces. A little distance or a new angle evens out the strings.',
    why: {
      'Cut that string’s frequencies with a narrow EQ': 'The music moves between strings, and a fixed EQ cannot follow it. Move the mic instead.',
      'Ask the player to avoid that string where possible': 'The music decides the strings; the mic should serve all four.',
    },
  },
  feedbackSymptom('va.sym.feedback', W),
  hollowSymptom('va.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'va.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic viola setup in the order you would do them.',
    steps: [
      { text: 'Hear the viola unamplified: C and A strings, quiet and strong bowing, pizzicato', early: 'Start by listening to the player in the room.' },
      { text: 'Mark the bow’s full arc and the player’s sway; note neighbors and monitors', early: 'Know the space before choosing where a mic can go.' },
      { text: 'Choose the mic and a stand or an approved mount', early: 'Choose once you know the sound and the space.' },
      { text: 'With the player stopped, place the mic in front and a little above, clear of the bow', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set input gain on quiet AND strongest passages, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Change one variable at a time, same phrase, matched levels', early: 'Compare only once the level is set safely.' },
      { text: 'Secure the stand and cable; recheck the bow’s sweep and the player’s movement', early: 'Secure it last, then watch the player’s whole motion again.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain for the loudest passage, and check a transmitter’s input too, if one is used.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'va.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Overdub in a dense pop arrangement: the viola needs more definition and separation. One channel, phantom available.',
    setups: [
      { id: 'a', label: 'Compact cardioid 20–30 cm from the bridge, aimed at the bridge and top', ok: true, power: 'phantom', feedback: 'A suggested starting point: closer and aimed, for definition — listen for bow noise and the C string.' },
      { id: 'b', label: 'Compact cardioid aimed toward the body, a little farther back', ok: true, power: 'phantom', feedback: 'A suggested starting point that favors weight over definition — check that the viola still stands out in this dense arrangement.' },
      { id: 'c', label: 'Small condenser 1.2 m away, to catch the room', ok: false, power: 'phantom', feedback: 'A mic that far away adds room, not the definition and separation the brief asks for.' },
      { id: 'd', label: 'A mic clamped to the bridge for the most definition', ok: false, power: 'phantom', feedback: 'Never clamp a mic to the bridge: the clamp can dull the sound and damage the instrument.' },
      { id: 'e', label: 'A stand mic beside the bow hand, as close to the strings as possible', ok: false, power: 'phantom', feedback: 'That is the bow arm’s path: the mic would be struck.' },
    ],
    reasons: [docReason('the bridge'), clearReason('the bow’s full arc, the bow arm and the player’s head'), POWER_REASON, { id: 'r.prox', label: 'Close up, proximity effect can add useful body — I will check the C string', role: 'optional', feedback: 'A fair reason, checked by ear.' }, BRAND_REASON('viola'), LOUD_REASON],
    explain: 'Both aimed positions can pass. What counts is the reasoning: a sensible starting point, clearance, the power the mic needs, and listening for the bow noise and the C string.',
  },
  {
    id: 'va.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage; the violist turns and sways. One channel, phantom available, loud monitors.',
    setups: [
      { id: 'a', label: 'Miniature on a body clip made for the viola, aimed at the bridge, away from the face', ok: true, power: 'phantom', feedback: 'A suggested starting point that moves with the viola — check the fit and do a full motion test.' },
      { id: 'b', label: 'Miniature on a holder behind the bridge, over the strings, with the tone checked by ear', ok: true, power: 'phantom', feedback: 'A suggested starting point: steady as the player moves — compare the sound with the mic under and over the strings.' },
      { id: 'c', label: 'Small condenser 1 m in front, for a natural blended sound', ok: false, power: 'phantom', feedback: 'On a loud stage, a mic a meter away hears the monitors more than the viola, and the player can move out of its zone.' },
      { id: 'd', label: 'A violin clip pushed onto the viola without checking it fits', ok: false, power: 'phantom', feedback: 'Mounts are not interchangeable: use one made to fit this viola.' },
      { id: 'e', label: 'A supercardioid with the wedge straight behind it, trusted to reject it', ok: false, power: 'phantom', feedback: 'A supercardioid has a rear lobe: straight behind is not its best rejection.' },
    ],
    reasons: [docReason('the bridge’s foot or the strings behind the bridge'), clearReason('the bow, the bow arm, the chin and shoulder rests and the face'), POWER_REASON, { id: 'r.move', label: 'A mic on the viola keeps the same sound as the player turns', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON('viola'), { id: 'r.iso', label: 'A mic on the viola makes it an isolated source', role: 'wrong', feedback: 'A mounted mic still hears the stage and the monitors; check them with the monitors on.' }],
    explain: 'Both miniatures can pass. What counts is the reasoning: a mount that fits this viola, clearance from the bow and the face, the power the mic needs, and a full motion test.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: how does a bow keep a note going?', options: ['It strikes the string very fast', 'It grips the string, then lets it slip', 'It presses the string against the fingerboard'], after: 'Now go EVENT by EVENT (or PLAY ONCE) and watch the string, the bridge and the top.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you bring a cardioid from a meter to 25 cm from the viola. What changes?', options: ['More definition, and more low end', 'More of the room', 'It depends on this viola'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'Where does a supercardioid aimed at the viola reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'How is a viola held and played?',
    options: ['Upright on the floor like a cello', 'Under the chin like a violin, with a bow', 'Flat on the lap, plucked like a harp'],
    correct: 'Under the chin like a violin, with a bow',
    explain: 'The viola is held like a violin — a little larger, a fifth lower — and bowed or plucked.',
    why: {
      'Upright on the floor like a cello': 'That is the cello; the viola sits under the chin.',
      'Flat on the lap, plucked like a harp': 'The viola is held at the shoulder and usually bowed.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'Which string is the viola’s lowest?',
    options: ['The C string, below the violin’s range', 'The E string, the same as the violin’s top', 'The G string, the same as the cello’s lowest'],
    correct: 'The C string, below the violin’s range',
    explain: 'The viola’s strings are C, G, D, A: its low C (about 131 Hz) lies below the violin’s lowest G.',
    why: {
      'The E string, the same as the violin’s top': 'The viola has no E string; its top string is A.',
      'The G string, the same as the cello’s lowest': 'The viola’s lowest is C; the cello’s lowest is a lower C.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A capsule very close to one part of the viola tends to…',
    options: ['Hear that part’s own sound, not the blended instrument', 'Hear the whole viola, evenly balanced from end to end', 'Lose the viola’s low notes entirely, whatever it plays'],
    correct: 'Hear that part’s own sound, not the blended instrument',
    explain: 'Close up, one region dominates; at a distance, the body, the strings and the room blend.',
    why: {
      'Hear the whole viola, evenly balanced from end to end': 'That is what a little distance tends to give.',
      'Lose the viola’s low notes entirely, whatever it plays': 'A close mic hears low notes; the issue is one region dominating.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'How does a bow keep a note sounding?',
    options: ['It grips the string, then lets it slip back, every cycle', 'It strikes the string again and again, very fast, like a hammer', 'It holds the string still against the fingerboard'],
    correct: 'It grips the string, then lets it slip back, every cycle',
    explain: 'Grip and slip, once every vibration: the bow feeds the string as long as it moves.',
    why: {
      'It strikes the string again and again, very fast, like a hammer': 'A bow never strikes. It grips and lets go.',
      'It holds the string still against the fingerboard': 'The left hand presses the string down to choose the note; the bow sets it vibrating.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'What must a stand mic and its cable stay clear of around a violist?',
    options: ['The bow’s full arc, the bow arm and the player’s head', 'The music stand, so the player can read the music', 'The audience’s view of the viola and the player'],
    correct: 'The bow’s full arc, the bow arm and the player’s head',
    explain: 'Clearance comes first. Stay clear of everything that moves, and of the head at the chin rest.',
    why: {
      'The music stand, so the player can read the music': 'Sight lines matter, but safety is about what moves.',
      'The audience’s view of the viola and the player': 'The view matters less than the player’s movement.',
    },
  },
  hearingDiag('q.6', W),
];

const floorY = STANDING.floorY;
const wedges: Wedge[] = [
  {
    id: 'wedge',
    label: 'the player’s floor wedge, in front, facing back at them',
    short: 'WEDGE',
    p: { x: 1500, y: floorY, z: 150 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'On the floor in front, facing back at the player. With the mic aimed back at the viola, the wedge is below it, only a little past 90° off the mic’s axis. Tilt the mic’s front up to bring the wedge closer to the mic’s best rejection.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
  {
    id: 'side',
    label: 'another player’s wedge, off to the violist’s left',
    short: 'SIDE WEDGE',
    p: { x: 1350, y: floorY, z: -1250 },
    lift: 150,
    faces: { x: -0.6, y: 0, z: 0.8 },
    note: 'Off to one side, facing another player: well off the mic’s axis.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
];

export const C09B_LESSON: Lesson = {
  id: 'C09b',
  labId: 'strings',
  title: 'Viola',
  subtitle: 'A stand in front, a cardioid aimed at one area, or a miniature',
  noun: { one: 'viola', many: 'violas' },
  model: VIOLA_MODEL,
  micTypeIds: ['sdcCard', 'strMini'],
  zones: VIOLA_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The viola is the violin’s larger, lower relative, held the same way under the chin. Its four strings — C, G, D, A — run over a bridge that passes their vibration into the hollow body. It is bowed or plucked (pizzicato).', src: 'DPA-VLA' },
    { title: 'WHERE YOU MEET IT', text: 'String quartets and orchestras, chamber music, studio sessions — and solo and live work too. This lesson covers one viola: a studio solo, a spot in an ensemble, and a live stage.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'It fills the middle of the string sound — inner voices and harmonies — and takes melodies of its own, with a darker color than the violin. The sound that supports a quartet may differ from the focused tone needed beside amplified instruments.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'Violas vary in size and tone more than violins; this lab draws one about 39 cm in body length. Its lowest note, the open C, is about 131 Hz.', src: 'MET-BANKS' },
  ],
  sound: {
    stages: [
      { title: 'The bow grips the string', text: 'Rosin on the bow hair grips the string and drags it sideways with the bow. The real move is tiny; it is drawn many times larger here.' },
      { title: 'The string slips back', text: 'When the string’s pull gets stronger than the grip, it slips back past its resting place, and the hair catches it again — once every vibration: that is how a bow keeps a note going.' },
      { title: 'The string rocks the bridge', text: 'The vibrating strings pull the top of the bridge from side to side, and the bridge rocks on its two feet.' },
      { title: 'The bridge drives the top', text: 'Under one foot the top moves in and out; under the other, the soundpost holds the top nearly still and passes the motion to the back. The top, the back and the air inside all vibrate.' },
      { title: 'Sound leaves the body', text: 'Sound leaves from the whole top and back and the f-holes, each part differently. At a distance the ear hears them blended with the room; very close, a mic hears one region’s own sound.' },
    ],
    attack: 'The start of a note: the bow catching the string (or a finger’s pluck) — strongest where the bow meets the strings. A capsule close to the bow tends to hear more of it.',
    body: 'The sustained tone: the strings, the bridge, the top and back and the air inside ringing together. A mic at a little distance tends to hear the viola whole, with the room. Both are tendencies — violas vary.',
    head: { diameterMm: 0, rods: 0, label: 'the C string', strikeSrc: 'PHYS-ET' },
  },
  setting: {
    items: [
      { id: 'viola', label: 'the viola and the violist', short: 'VIOLA', note: 'Held under the chin on the left shoulder, the scroll forward and to the left. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'viola/GEOMETRY_PROPOSAL.md (violin posture, tail 20 mm lower)' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'bow', label: 'the bow’s arc and the bow arm', short: 'BOW', note: 'The bow travels its whole length across the strings and reaches far out to the player’s right; the bow arm swings with it. No mic, stand or cable goes there.', prov: { kind: 'illustrative', reason: 'violin/GEOMETRY_PROPOSAL.md §3 bow envelope' }, tag: 'KEEP CLEAR', scene: 'kit' },
      { id: 'head', label: 'the chin rest and the player’s head', short: 'HEAD', note: 'The jaw rests on the chin rest; a shoulder rest lies under the back. A clip must clear both — and point away from the face.', prov: { kind: 'illustrative', reason: 'proposal head sphere' }, tag: 'KEEP CLEAR', scene: 'kit' },
      { id: 'stand', label: 'the music stand', short: 'MUSIC STAND', note: 'In front of the player: keep their view of the music and the group clear.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SIGHT LINE', scene: 'kit' },
      { id: 'violin', label: 'a violin nearby', short: 'VIOLIN', note: 'In a quartet the violins sit close by; a spot mic on the viola hears them too.', prov: { kind: 'illustrative', reason: 'a typical quartet seating' }, tag: 'SPILL', scene: 'kit' },
      { id: 'cello', label: 'a cello nearby', short: 'CELLO', note: 'The cello sits on the other side. It is loud in the low end, and its body reflects sound too.', prov: { kind: 'illustrative', reason: 'a typical quartet seating' }, tag: 'SPILL', scene: 'kit' },
      { id: 'wedge', label: 'the player’s wedge (monitor)', short: 'WEDGE', note: 'On a stage, a floor monitor in front, facing back at the player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'another player’s wedge', short: 'SIDE WEDGE', note: 'Off to one side, facing another player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Live, the audience already hears the acoustic viola; the PA adds what the room needs.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'main', label: 'a main pair for the group', short: 'MAIN PAIR', note: 'In a recording of a group, a main pair hears the whole ensemble; a viola mic is a spot mic that supports it.', prov: { kind: 'illustrative', reason: 'a generic main pair' }, tag: 'MAIN PAIR', scene: 'studio' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'No wedges on the floor; hear the viola in the room before placing a mic.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors on the floor, the PA facing the audience, and louder neighbors. A closer mic can make the viola louder compared with the stage sound, but check that its tone is still right. A mounted miniature follows the player.',
    studio: 'STUDIO: no wedges, a room to hear first, and time to try many placements. Stop the player before each move. One stand mic often carries the whole viola; in a group, the main pair may carry it already.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic viola setup for a studio solo, an ensemble spot and a live stage, and explain what would justify a second mic. With a real viola and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'posture', label: 'Player', kind: 'choice', choices: ['standing', 'seated'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser, cardioid', 'small condenser, omni', 'miniature on a clip or holder', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance from the bridge (or name another part)', kind: 'text' },
      { id: 'notes', label: 'What you heard (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The viola’s height above the floor (the violin’s hold, 20 mm lower; 450 mm lower again seated) — drawing defaults — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The viola is drawn at one museum instrument’s size (body 388 mm, bouts, rib, string length 352); violas vary 15–17 in. Stop (215), bridge height, arching, the fingerboard and the bow length (740) are drawing defaults.', dims: [] },
    { text: 'The bow’s sweep, the bow hand, the bow arm, the left hand and the player’s head — illustrative envelopes; the player’s body and the chair (seated) are drawn from the proposal’s head and tail positions.', dims: [] },
    { text: 'The 0.5–1.2 m front distance is the lesson’s own audition range; the aimed cardioid’s 15–40 cm, and the clip and holder distances, are drawing defaults.', dims: [] },
    { text: 'The miniature’s capsule and gooseneck reach, the small condenser’s diameter, and whether a body clip fits this viola’s depth (rib 35 mm plus the arching) — to check on the real instrument.', dims: [] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules; the stand distance in particular is only a loose guide. Every viola, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one player in a typical hold, the bow’s sweep as a keep-clear area that appears as the mic comes close, mic patterns and the two-mic comb filter as textbook shapes, and string and body motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped, and only with their agreement.',
  copy: VIOLA_COPY,
};
