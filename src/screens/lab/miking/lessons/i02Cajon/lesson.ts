/**
 * I02 CAJÓN — the lesson's pages as DATA (blueprint §7). Words from the
 * owner's lesson (docs/labs/miking/source_text/Cajon-Miking-Technique-
 * Research.txt, "L<n>" in COMMENTS only) with the fixes in CORRECTIONS_LOG.md
 * (CJ-xx) applied. OWNER RULING 2026-10-04: starting points; no source,
 * brand or model in learner text; no badges; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupTask, Symptom } from '../../engine/model/types.ts';
import { BRAND_REASON, cardioidNull, CLEAR_REASON, contactSymptom, feedbackSymptom, firstNotch, gainCheck, hearingCheck, louderIsNotBetter, monoSymptom, moveRemovesDelay, noPhantom, PEAK_REASON, polarityKeepsDelay, POWER_REASON, quickHearing, setupOrder, slowMeter, TECH_REASON, type SpWords } from '../shared/smallperc/commonItems.ts';
import type { SpLesson } from '../shared/smallperc/family.ts';
import { STAGE_THINGS, stageItems, standingWedges } from '../shared/smallperc/stage.ts';
import { CAJ_MODEL } from './geometry.ts';
import { CAJ_ZONES } from './model.ts';
import { CAJ_COPY } from './copy.ts';

const W: SpWords = { p: 'caj', the: 'the cajón', a: 'a cajón', noun: 'cajón', player: 'player', loudest: 'the strongest bass or slap stroke' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the cajón',
    goal: 'Get to know the cajón — what it is, where you meet it, what it does in the music, where its port is and how the player sits on it — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A wooden box the player sits on and strikes: the plate and the box make the sound, wires add a buzz on most cajones, and the port lets out the low end. Find THIS cajón’s port first.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a stroke becomes the cajón’s sound — the plate, the wires, the air in the box and the port — and what a center stroke and a corner slap each move.',
    credit: { scenarios: ['caj.snd.1', 'caj.snd.2', 'caj.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'Center strokes pump the box’s air (bass, much of it from the port); corner slaps flex the top of the plate against the wires (snare-like). The port also puffs air.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the cajón is played — the player seated beside singers and guitarists — and what to do before you place any mic.',
    credit: { scenarios: ['caj.set.1', 'caj.set.hear', 'caj.set.2'], note: 'Answer the three checks.' },
    takeaway: 'Find the port; map both hands, the knees, the heels and the way off the box; leave the snare wires alone. Protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the cajón by its properties — pattern, power, size, how it handles the strongest bass stroke and the port’s air — not by its brand.',
    credit: { scenarios: ['caj.mic.1', 'caj.mic.peak', 'caj.mic.power', 'caj.mic.clamp', 'caj.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Cardioid condensers and low-frequency dynamics are both used on the cajón. Use a port clamp only when it is made for the port and the player agrees.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — in front of the plate (close and dead center, or about 30–40 cm out just below the top edge, angled down), or at the port. Stay clear of both hands, the knees and the way off the box.',
    credit: { scenarios: ['caj.place.1', 'caj.place.2', 'caj.place.3', 'caj.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Front for attack and slap, port for low end and air: two separate starting points, so do not average them. Keep the mic clear of the hands, the legs, the rocking box and the way off it.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern rejects a loud unwanted source — and decide between one mic and two.',
    credit: { scenarios: ['caj.ctx.1', 'caj.ctx.2', 'caj.ctx.studio', 'caj.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the downstage wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'On a live stage, one practical mic may be enough; keep only the channels that help. Check low-end feedback with the whole PA on. Never add gain to beat feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See how a front mic and a port mic interact — they face opposite ways, arrival times differ, comb-filter notches appear — and what polarity does and does not change.',
    credit: { scenarios: ['caj.two.1', 'caj.two.2', 'caj.two.3', 'caj.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Compare BOTH polarities in mono while the player plays a full rhythm, and move a mic: flipping one channel is something to try, not a rule. Polarity does not remove a delay.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the stroke, the port and the balance first — then position, polarity, the stand, spill and the monitors.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second mic.',
    credit: { scenarios: ['caj.prac.order', 'caj.prac.gain', 'caj.prac.setup1', 'caj.prac.setup2', 'caj.prac.3', 'caj.mix.1', 'caj.mix.2', 'caj.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional.' },
    takeaway: 'To pass, choose a safe first mic, add a second only when the bass or the slap needs its own mic, map both hands’ arcs and the exit, test bass and slap with the band, and check mono and feedback. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson refs (comments only): snd L7-L9 · set L8, L37-L38 · mic L34-L35 ·
 * place L11-L12, L32-L33 · ctx L45-L57 · two L13 · prac L59-L64, L81. */
const scenarios: MikingScenario[] = [
  {
    id: 'caj.snd.1',
    page: 'sound',
    prompt: 'Why is the cajón an idiophone, not a drum with a head?',
    options: ['Its wooden plate and box vibrate — no stretched head', 'Its front plate is a thin skin stretched tight over the box', 'The snare wires inside are what make it sound'],
    correct: 'Its wooden plate and box vibrate — no stretched head',
    explain: 'The wood itself vibrates; the names “bass” and “snare” describe the sounds, not a stretched skin.',
    why: {
      'Its front plate is a thin skin stretched tight over the box': 'The hands strike a wooden plate, not a stretched skin.',
      'The snare wires inside are what make it sound': 'The wires add a buzz to the plate; the box is the instrument.',
    },
  },
  {
    id: 'caj.snd.2',
    page: 'sound',
    prompt: 'A center stroke, then a top-corner slap. What changes?',
    options: ['Low bass from the center, a snare-like slap at the corner', 'Very little — the plate sounds much the same wherever it is struck', 'The corner stroke is lower in pitch than the center stroke'],
    correct: 'Low bass from the center, a snare-like slap at the corner',
    explain: 'Center hits give the low thump; top-corner hits give a snare-like slap with the wires.',
    why: {
      'Very little — the plate sounds much the same wherever it is struck': 'Where the hand lands decides whether you hear bass or slap.',
      'The corner stroke is lower in pitch than the center stroke': 'The center gives the low end; the corner gives the slap.',
    },
  },
  {
    id: 'caj.snd.3',
    page: 'sound',
    prompt: 'What comes out of the port on a bass stroke, along with the low end?',
    options: ['A puff of air', 'Nothing but sound', 'Only the slap'],
    correct: 'A puff of air',
    explain: 'The port can send an air pulse toward a mic — some cajón models come with a port filter for that reason.',
    why: {
      'Nothing but sound': 'Bass strokes push air out of the port too.',
      'Only the slap': 'The port carries much of the low end, not the slap.',
    },
  },
  {
    id: 'caj.set.1',
    page: 'setting',
    prompt: 'What do you find out first, before you place a cajón mic?',
    options: ['Where THIS cajón’s port actually is', 'Which brand of mic the player prefers to use', 'How loud the cajón is compared with the drums'],
    correct: 'Where THIS cajón’s port actually is',
    explain: 'Do not assume every cajón has a rear hole: front-facing ports and other designs change the setup.',
    why: {
      'Which brand of mic the player prefers to use': 'The port and the player’s space come first.',
      'How loud the cajón is compared with the drums': 'Level matters later; the port’s location comes first.',
    },
  },
  hearingCheck(W),
  {
    id: 'caj.set.2',
    page: 'setting',
    prompt: 'Which space must a stand and cable stay out of?',
    options: ['The hands’ arcs, knees, heels, rocking and the way off the box', 'Only the space right in front of the plate, where the hands strike', 'Only the port’s air, behind the player'],
    correct: 'The hands’ arcs, knees, heels, rocking and the way off the box',
    explain: 'Keep the mic, grille, boom and cable clear of the hands’ arcs, the knees, ankles and heels, any rocking of the box, and the space where the player sits, stands and leaves.',
    why: {
      'Only the space right in front of the plate, where the hands strike': 'Knees, heels and the exit path matter too.',
      'Only the port’s air, behind the player': 'The hands and legs are in front.',
    },
  },
  {
    id: 'caj.mic.1',
    page: 'microphone',
    prompt: 'Which mic types do engineers use on a cajón?',
    options: ['A cardioid condenser, or a low-frequency dynamic', 'Only one specific model — no other will do', 'Only an omni mic, because the box is a large, spread-out source'],
    correct: 'A cardioid condenser, or a low-frequency dynamic',
    explain: 'A cardioid condenser is one working choice; a low-frequency dynamic, like those in drum-mic sets, is another. No model is mandatory.',
    why: {
      'Only one specific model — no other will do': 'No model is mandatory: choose by properties.',
      'Only an omni mic, because the box is a large, spread-out source': 'Engineers use cardioids on the cajón too; whether an omni works well depends on the room.',
    },
  },
  slowMeter(W),
  noPhantom(W),
  {
    id: 'caj.mic.clamp',
    page: 'microphone',
    prompt: 'When is it OK to use a clip-on mic at the port?',
    options: ['Only on a clamp made for the port, with the player’s say-so', 'Whenever the stage is crowded and short of stands and booms', 'When it rests loose inside the box, on the bottom'],
    correct: 'Only on a clamp made for the port, with the player’s say-so',
    explain: 'Do not fasten a clamp to thin wood or into a port unless that hardware is designed for this cajón model, and never put a loose mic inside the box.',
    why: {
      'Whenever the stage is crowded and short of stands and booms': 'A crowded stage does not make any clamp a safe fit.',
      'When it rests loose inside the box, on the bottom': 'Never put a loose mic inside the box: it can touch the wires.',
    },
  },
  {
    id: 'caj.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A port mic pops on every bass stroke. What is happening?',
    options: ['The port’s air is reaching the mic', 'The mic is faulty, so replace it with a spare', 'The slaps are too loud on stage'],
    correct: 'The port’s air is reaching the mic',
    explain: 'Offset or move the mic first. Then check that any port filter or windscreen suits the job, and lower the gain only if the input overloads.',
    why: {
      'The mic is faulty, so replace it with a spare': 'Pops caused by moving air tell you to check the mic’s position, not to replace the mic.',
      'The slaps are too loud on stage': 'The pops come with the bass strokes, from the port.',
    },
  },
  {
    id: 'caj.place.1',
    page: 'placement',
    prompt: 'One example puts the front mic close, another 30–40 cm out. Which is right?',
    options: ['Both are working examples — compare by ear', 'The close one — close is the better choice on a cajón', 'Average them: put the mic at about 25 cm'],
    correct: 'Both are working examples — compare by ear',
    explain: 'These are different engineers’ working examples. They are not two distances to average, and neither one guarantees the same sound.',
    why: {
      'The close one — close is the better choice on a cajón': 'A close mic favors attack, but it also sits near the hands.',
      'Average them: put the mic at about 25 cm': 'The average of two working examples is not a working example itself.',
    },
  },
  {
    id: 'caj.place.2',
    page: 'placement',
    prompt: 'The front mic needs more slap. What do you try first?',
    options: ['Aim it higher or toward a corner', 'A big boost on the channel’s top end', 'Ask the player to slap much harder'],
    correct: 'Aim it higher or toward a corner',
    explain: 'Moving the aim upward or toward a corner may reveal slap and snare detail; aiming toward the middle may bring out more of the bass strokes.',
    why: {
      'A big boost on the channel’s top end': 'Placement first; EQ lifts the spill too.',
      'Ask the player to slap much harder': 'How the player plays is part of the music. Change the setup, not the playing.',
    },
  },
  {
    id: 'caj.place.3',
    page: 'placement',
    prompt: 'The port is on the FRONT of this model. Where does the port mic go?',
    options: ['At the front, offset from the port’s air', 'Behind the player, where ports usually are', 'Inside the box, through the port hole'],
    correct: 'At the front, offset from the port’s air',
    explain: 'A port on the front changes which side matters: the port mic goes in front, offset from the port’s air.',
    why: {
      'Behind the player, where ports usually are': 'There is no rear hole on this model.',
      'Inside the box, through the port hole': 'Never put a loose mic inside the box.',
    },
  },
  {
    id: 'caj.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · The slaps vanish behind a big, boomy low end. What is the likely cause?',
    options: ['A port-heavy balance hiding the attack', 'The snare wires have come loose inside', 'The room is too dry for a cajón'],
    correct: 'A port-heavy balance hiding the attack',
    explain: 'Check the front aim, the player’s technique, the wires (with consent) and whether a port-heavy balance hides the attack.',
    why: {
      'The snare wires have come loose inside': 'Possible — but check the balance first, and touch the wires only with consent.',
      'The room is too dry for a cajón': 'When boom covers the slap, check the balance first, not the room.',
    },
  },
  {
    id: 'caj.ctx.1',
    page: 'context',
    prompt: 'A small live stage: does the cajón need two mics?',
    options: ['Not always — one practical mic may suffice', 'Yes — a cajón needs a front and a port mic on stage', 'Yes — one mic cannot hear a cajón live'],
    correct: 'Not always — one practical mic may suffice',
    explain: 'Each open channel can increase spill and feedback; keep only channels that improve the house mix or a monitor mix.',
    why: {
      'Yes — a cajón needs a front and a port mic on stage': 'A second mic is optional. Add one only for a clear reason.',
      'Yes — one mic cannot hear a cajón live': 'One front or port mic is often enough.',
    },
  },
  {
    id: 'caj.ctx.2',
    page: 'context',
    prompt: 'The singer and guitar dominate the cajón’s mic. What do you reconsider first?',
    options: ['The distance, the pattern and the layout', 'More gain on the cajón’s channel', 'A gate set tight on the cajón’s channel to keep spill out'],
    correct: 'The distance, the pattern and the layout',
    explain: 'Reconsider the mic distance and pattern, the ensemble layout and whether a second open mic is useful.',
    why: {
      'More gain on the cajón’s channel': 'More gain on the cajón’s channel lifts the singer and the guitar too.',
      'A gate set tight on the cajón’s channel to keep spill out': 'Ghost notes would vanish with the spill.',
    },
  },
  {
    id: 'caj.ctx.studio',
    page: 'context',
    prompt: 'You record a solo cajón in a good room. Can one distant mic be enough?',
    options: ['It can carry the whole box and the room', 'Not for a cajón — a mic must be close', 'Only with a second mic inside the box as well, for the bass'],
    correct: 'It can carry the whole box and the room',
    explain: 'In a suitable room a single, more distant mic can represent the whole instrument — with more of the room and anything else in it.',
    why: {
      'Not for a cajón — a mic must be close': 'In a good room, a mic farther back can work well too.',
      'Only with a second mic inside the box as well, for the bass': 'Never put a loose mic inside the box.',
    },
  },
  {
    id: 'caj.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Footsteps and thumps from the floor reach the mic. Where do you look first?',
    options: ['The stand, the cable, a clamp and the floor', 'The plate — it needs a firmer stroke from the player', 'The snare wires — they need tightening'],
    correct: 'The stand, the cable, a clamp and the floor',
    explain: 'Check the stand and cable contact, clamp vibration, the floor and the player’s movement.',
    why: {
      'The plate — it needs a firmer stroke from the player': 'Footsteps come through the floor and stand.',
      'The snare wires — they need tightening': 'The wires are the player’s, and not the cause here.',
    },
  },
  polarityKeepsDelay(W),
  firstNotch(W),
  {
    id: 'caj.two.3',
    page: 'twoMic',
    prompt: 'Front plus port, and the blend sounds thin. Should you compare both polarities in mono before deciding?',
    options: ['Yes — both states in mono, then move a mic if needed', 'No — with opposite-facing mics, one channel must be flipped', 'No — set it once and there is no need to check it again'],
    correct: 'Yes — both states in mono, then move a mic if needed',
    explain: 'Flipping one channel is a common first thing to try with a front and a port mic — not an automatic rule for every cajón, mic pattern and placement. Compare both states in mono while the player plays a full rhythm, and move a mic if neither works.',
    why: {
      'No — with opposite-facing mics, one channel must be flipped': 'Which state sounds better depends on the setup: try both, then judge by ear.',
      'No — set it once and there is no need to check it again': 'Listen in mono each time, while the player plays a full rhythm.',
    },
  },
  louderIsNotBetter(W),
  gainCheck(W),
  {
    id: 'caj.prac.3',
    page: 'practice',
    prompt: 'What would justify adding the port mic to a front mic?',
    options: ['A clear need to balance low end and attack', 'A rule that a cajón takes two mics, front and port', 'The front mic is not loud enough on its own in the mix'],
    correct: 'A clear need to balance low end and attack',
    explain: 'Use two channels when the front attack and the box’s low end need independent balance.',
    why: {
      'A rule that a cajón takes two mics, front and port': 'There is no such rule: one mic is often enough.',
      'The front mic is not loud enough on its own in the mix': 'Level comes from gain, not another mic.',
    },
  },
  {
    id: 'caj.mix.1',
    page: 'practice',
    prompt: 'A starting point says “30–40 cm from the plate”. What else do you need to know before you place the mic?',
    options: ['The hands’ arcs, the knees, the port and the exit', 'The cajón’s maker, so the number fits its size', 'Nothing more: the number already says where it goes'],
    correct: 'The hands’ arcs, the knees, the port and the exit',
    explain: 'The player’s motion sets the clearance; the port’s air sets where the mic must not sit; a clear way out keeps the player safe.',
    why: {
      'The cajón’s maker, so the number fits its size': 'The maker does not change the player’s arcs.',
      'Nothing more: the number already says where it goes': 'A distance is not enough: you also need to know the player’s motion and the mic’s aim.',
    },
  },
  cardioidNull(W),
  moveRemovesDelay(W),
];

const symptoms: Symptom[] = [
  {
    id: 'caj.s.weak',
    observation: 'Hollow or weak bass',
    firstChecks: 'The center stroke, the front/port balance — and do two mics cancel in mono?',
    options: ['The balance and the mono sum; then position and polarity', 'A big low-end boost on the front channel’s EQ to fill it out', 'Ask the player to hit the center much harder'],
    correct: 'The balance and the mono sum; then position and polarity',
    explain: 'Listen to the center stroke and the balance; then test the two mics’ spacing and polarity — keep only what helps.',
    why: {
      'A big low-end boost on the front channel’s EQ to fill it out': 'A boost cannot really undo a cancellation.',
      'Ask the player to hit the center much harder': 'How the player plays is part of the music. Change the setup, not the playing.',
    },
  },
  {
    id: 'caj.s.pop',
    observation: 'The port channel booms or pops',
    firstChecks: 'Is the mic in the port’s air? What is this cajón’s port design?',
    options: ['Offset or move the mic; check the port filter', 'Tape over the port so the air cannot reach the mic', 'A high-pass filter set as high as it goes on the port channel'],
    correct: 'Offset or move the mic; check the port filter',
    explain: 'Offset or move the mic, check that any port filter or windscreen suits the job, and lower the gain only if the input overloads.',
    why: {
      'Tape over the port so the air cannot reach the mic': 'Never block or modify the port to solve a mic problem.',
      'A high-pass filter set as high as it goes on the port channel': 'It cuts the bass that the port mic is there to pick up.',
    },
  },
  {
    id: 'caj.s.slap',
    observation: 'Corner slaps or snare disappear',
    firstChecks: 'The front aim, the technique, the wires — or a port-heavy balance?',
    options: ['The front aim and the balance; the wires only with consent', 'Tighten the snare wires inside the box as far as they go', 'A gate on the port channel, opened wide'],
    correct: 'The front aim and the balance; the wires only with consent',
    explain: 'Check the front aim, the player’s technique, how the wires inside are set (with the player’s consent), and whether a port-heavy balance hides the attack.',
    why: {
      'Tighten the snare wires inside the box as far as they go': 'The wires are the player’s to change.',
      'A gate on the port channel, opened wide': 'Most of the slap comes through the front mic, not the port mic.',
    },
  },
  {
    id: 'caj.s.thump',
    observation: 'Footsteps or thumps from the floor enter the mic',
    firstChecks: 'Stand and cable contact, clamp vibration, the floor?',
    options: ['The stand, cable, clamp and floor', 'A high-pass on the front channel', 'A heavier mic on the stand, so it moves less'],
    correct: 'The stand, cable, clamp and floor',
    explain: 'Check stand and cable contact, clamp vibration, the floor and the player’s movement.',
    why: {
      'A high-pass on the front channel': 'First stop the thumps from getting in through the stand and floor; a filter can thin the bass.',
      'A heavier mic on the stand, so it moves less': 'The vibration comes through the stand and floor.',
    },
  },
  feedbackSymptom(W),
  monoSymptom(W),
  contactSymptom(W),
];

const setupTasks: SetupTask[] = [
  {
    id: 'caj.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A studio session: a rear-port cajón with snare wires, played seated; bass strokes, slaps and ghost notes. Phantom power is available.',
    setups: [
      { id: 'a', label: 'Small condenser about 35 cm in front, just below the top edge, angled down at the plate', ok: true, power: 'phantom', feedback: 'The mic is clear of the hands and knees and hears the whole plate. It needs phantom power, which this channel has.' },
      { id: 'b', label: 'That front mic plus a dynamic about 20 cm behind, offset toward the port', ok: true, power: 'phantom', feedback: 'A front mic plus a port mic lets you control the low end separately. Check both polarities in mono.' },
      { id: 'c', label: 'A loose mic laid inside the box through the port', ok: false, power: 'phantom', feedback: 'Never put a loose mic inside the box: it can touch the wires and get trapped.' },
      { id: 'd', label: 'A mic 5 cm from the plate’s top corner', ok: false, power: 'phantom', feedback: 'Inside the hands’ arcs — the player would hit it.' },
      { id: 'e', label: 'First, tape the snare wires to stop the buzz', ok: false, power: 'none', feedback: 'The wires are the player’s; never alter them without agreement.' },
    ],
    reasons: [{ id: 'r.doc', label: 'It starts about 30–40 cm from the middle of the plate, clear of both hands and the knees', role: 'required', feedback: 'Say what the distance is measured from, and how the mic stays clear.' }, CLEAR_REASON, POWER_REASON, PEAK_REASON, BRAND_REASON, TECH_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a start outside the player’s motion, a second mic only for a clear need, and power that matches the mic.',
  },
  {
    id: 'caj.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A small live stage: the player sits on a FRONT-PORT cajón beside a singer and an acoustic guitar. The spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'A low-frequency dynamic in front, offset from the upward-facing port', ok: true, power: 'none', feedback: 'The port is in front on this model; a dynamic needs no phantom.' },
      { id: 'b', label: 'A dynamic in front of the plate, angled down, a null toward the wedge', ok: true, power: 'none', feedback: 'One practical mic; a dynamic needs no phantom.' },
      { id: 'c', label: 'A mic behind the player, aimed at the back', ok: false, power: 'none', feedback: 'This model has no rear port — move the port mic to the front.' },
      { id: 'd', label: 'A small condenser in front of the plate', ok: false, power: 'phantom', feedback: 'This input has no phantom power, and this condenser needs it.' },
      { id: 'e', label: 'A mic straight down the port’s axis, 5 cm away', ok: false, power: 'none', feedback: 'Square in the port’s air: pops and boom.' },
    ],
    reasons: [{ id: 'r.doc', label: 'It is on the side where the port really is, offset from its air, outside the player’s motion', role: 'required', feedback: 'Say where the port is — and how the mic stays clear.' }, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Fewer open mics keep spill and feedback down', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, TECH_REASON],
    explain: 'Two setups pass. What counts is the reasoning: a position that suits where the port is, clearance, and a mic that works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: on a center stroke, where does much of the low end leave the box?', options: ['The port', 'The top of the box', 'The feet'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch the plate and the port.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'At its sides (90°)', 'Off to one side of the rear'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: a front mic aimed at the middle, or at a top corner — which hears more slap?', options: ['The middle', 'A top corner', 'It depends on this cajón'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge sits behind the mic and off to one side. Can a cardioid’s null reach it?', options: ['Yes — with a tilt of the mic', 'No — only a tighter pattern’s null can', 'It is already in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'A front and a rear mic face opposite ways. If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'caj.q.1',
    covers: 'instrument',
    prompt: 'What kind of instrument is a box cajón?',
    options: ['A struck idiophone', 'A drum with a stretched wooden head', 'A shaken rattle, like a maraca'],
    correct: 'A struck idiophone',
    explain: 'Its wood vibrates when struck — no stretched membrane.',
    why: {
      'A drum with a stretched wooden head': 'There is no stretched membrane; the wood itself sounds.',
      'A shaken rattle, like a maraca': 'It is struck by the hands.',
    },
  },
  {
    id: 'caj.q.2',
    covers: 'instrument',
    prompt: 'Can a cajón’s port face front, or sit somewhere other than the back?',
    options: ['Yes — some face front, or sit elsewhere', 'No — it sits behind the player on all of them', 'No — the port has to face the wall'],
    correct: 'Yes — some face front, or sit elsewhere',
    explain: 'Do not assume every cajón has a rear hole: front-facing and other ports exist.',
    why: {
      'No — it sits behind the player on all of them': 'A front-port model has none behind.',
      'No — the port has to face the wall': 'Where the port is depends on the model.',
    },
  },
  {
    id: 'caj.q.3',
    covers: 'sound',
    prompt: 'Where does the snare-like slap come from?',
    options: ['A top-corner stroke, with the wires', 'A center stroke, deep in the plate', 'The port, on each stroke the hands make'],
    correct: 'A top-corner stroke, with the wires',
    explain: 'Top-corner hits give the snare-like slap; the wires inside add the buzz.',
    why: {
      'A center stroke, deep in the plate': 'The center gives the low thump.',
      'The port, on each stroke the hands make': 'The port carries the low end and air.',
    },
  },
  {
    id: 'caj.q.4',
    covers: 'sound',
    prompt: 'A mic pointed straight into the port: is that the whole cajón’s sound?',
    options: ['No — it is one view, with air and boom', 'Yes — the port is where the sound is made', 'Yes — and it hears the slaps best'],
    correct: 'No — it is one view, with air and boom',
    explain: 'A mic pointed into the port does not automatically pick up the sound of the whole instrument.',
    why: {
      'Yes — the port is where the sound is made': 'The plate makes the attack and slap.',
      'Yes — and it hears the slaps best': 'The slaps come from the plate.',
    },
  },
  {
    id: 'caj.q.5',
    covers: 'setting',
    prompt: 'What decides how much space a front mic needs?',
    options: ['Both hands’ arcs, the knees, heels and the exit', 'The box’s width and its height', 'The length of the microphone’s body and its clip'],
    correct: 'Both hands’ arcs, the knees, heels and the exit',
    explain: 'No single clearance is safe for every player: the seated player’s whole movement decides.',
    why: {
      'The box’s width and its height': 'The box stays put; the hands move.',
      'The length of the microphone’s body and its clip': 'A mic can fit in the space and still be in the way of the hands.',
    },
  },
  quickHearing(W),
];

export const I02_LESSON: SpLesson = {
  id: 'I02',
  labId: 'percussion',
  title: 'Cajón',
  subtitle: 'A box you sit on: find the port first — front, back, or both — clear of the hands, the knees and the player’s path off the box',
  noun: { one: 'cajón', many: 'cajones' },
  model: CAJ_MODEL,
  micTypeIds: ['orchSdc', 'kickDynCard', 'portClip'],
  zones: CAJ_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    setupOrder(W, { text: 'Find the port; map both hands, the knees, heels and the way off the box', early: 'Start with the cajón, the player and the music.' }, { text: 'Hear whether one front mic — or one farther back — is already enough', early: 'Hear what one mic gives before you add a second.' }),
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A wooden box the player sits on and strikes: a struck idiophone — the plate and the box vibrate, with no stretched head. Wires or strings inside can add a snare buzz.', src: 'GRIN-CAJ' },
    { title: 'WHERE YOU MEET IT', text: 'Acoustic sets, singer-songwriter stages, flamenco and pop — often beside a singer and an acoustic guitar.', src: 'LESSON-CAJON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'A whole kit in a box: center strokes for the bass, top-corner slaps for the snare, ghost notes (very soft strokes) in between.', src: 'MEINL-JC50' },
    { title: 'ITS SIZE', text: 'One real cajón measures about 32 × 32 × 48 cm with an 18 cm port; the drawing here uses those sizes.', src: 'GRIN-CAJ' },
  ],
  sound: {
    stages: [
      { title: 'The hand strikes', text: 'A hand strikes the plate — center for bass, top corner for slap: the ATTACK.' },
      { title: 'The plate flexes', text: 'The plate flexes (drawn much larger); at the top the wires buzz against it.' },
      { title: 'The box’s air', text: 'The plate pushes and pulls the air in the box: the BODY and the low end.' },
      { title: 'Sound leaves', text: 'Sound leaves the plate and the port. The port lets out the low end, and a puff of air on bass strokes.' },
    ],
    attack: 'The hand on the plate: a sharp attack at a corner slap, a softer thump at the center.',
    body: 'The air in the box and the plate together: the low end, much of it out of the port. These are tendencies: boxes, floors and players vary.',
    head: { diameterMm: 318, rods: 0, label: 'the plate', strikeSrc: 'GRIN-CAJ' },
  },
  setting: {
    items: [
      { id: 'cajon', label: 'the cajón player', short: 'CAJÓN', note: 'Seated on the box, knees on either side of the plate; the way off the box is to their left — keep it clear. Every page of this lesson shows this player.', prov: { kind: 'illustrative', reason: 'a typical small-stage layout; no source gives positions' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'vocal', label: 'the singer and their mic', short: 'VOCAL MIC', note: 'Beside the cajón: their mic hears the box, and the cajón’s mic hears the voice.', prov: { kind: 'illustrative', reason: 'a typical small-stage layout' }, tag: 'ANOTHER MIC', scene: 'kit' },
      { id: 'guitar', label: 'the acoustic guitarist', short: 'GUITAR', note: 'Another open mic or pickup close by: spill both ways.', prov: { kind: 'illustrative', reason: 'a typical small-stage layout' }, tag: 'SPILL', scene: 'kit' },
      ...stageItems('the cajón', 'One front or port mic may be enough; add a second only when the bass or the slap needs its own mic.'),
    ],
    stage: 'LIVE: one practical front or port mic may suffice; check low-end feedback and the singer’s and guitar’s spill with the whole PA and monitors on.',
    studio: 'RECORDING: a front mic or a more distant room mic may capture the whole instrument; a port mic adds optional control. Listen to them together in mono.',
  },
  diagnostic,
  practice: {
    task: 'Choose a safe first mic, justify any front/port pair, map both hands’ arcs and the exit, test bass and slap with the band, and check mono and feedback. With a real cajón and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'inst', label: 'Cajón: model, port location, snares', kind: 'text' },
      { id: 'port', label: 'Port', kind: 'choice', choices: ['rear', 'front', 'other', 'none'] },
      { id: 'mic', label: 'Mic setup', kind: 'choice', choices: ['one front', 'one port', 'front + port', 'one farther back'] },
      { id: 'dist', label: 'Positions you tried', kind: 'text' },
      { id: 'pol', label: 'Front + port: which polarity, and why', kind: 'text' },
      { id: 'notes', label: 'What you heard (bass, slap, air, spill)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The port’s height on the back (300 mm), the plate’s thickness (4 mm), the feet (8 mm), and the front-port model’s set-back plate (69 mm), ledge (170 mm) and port (Ø 100) — drawing defaults; the box and port sizes are a museum example’s.', dims: ['portH', 'plateT', 'feet', 'setBack', 'ledgeH', 'portF'] },
    { text: 'The seated player — hips, knees, heels, both hands’ arcs (drawn out to 130 mm from the plate), the box rocking back, the way off — ILLUSTRATIVE.', dims: [] },
    { text: 'The close front spot (about 15–18 cm) and the wider front and rear positions (30–40 cm; about 20 cm) are two practitioners’ working examples, not a standard.', dims: [] },
  ],
  live: { wedges: standingWedges('the cajón') },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every cajón, player, floor and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: a box cajón with a seated player, the plate’s flex drawn as a shape, a front-port model with a vertical set-back plate (real ones slant), mic patterns and the two-mic comb filter as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  copy: CAJ_COPY,
  sp: {
    strikeTitle: 'Strike to sound',
    close: { side: { u0: -560, u1: 560, v0: -1250, v1: 40 }, top: { u0: -560, u1: 560, v0: -420, v1: 420 } },
    plan: {
      box: { u0: -2600, u1: 2700, v0: -2100, v1: 2100 },
      things: [
        { id: 'cajon', kind: 'drums', u: 0, v: 0, scene: 'all' },
        { id: 'vocal', kind: 'micstand', u: 850, v: -1000, scene: 'all' },
        { id: 'guitar', kind: 'player', u: -100, v: 1150, scene: 'all', holds: 'aguitar' },
        ...STAGE_THINGS,
      ],
      cue: {
        wall: 'u1',
        hubAt: 300,
        stations: [
          { of: 'cajon', at: { u: -350, v: 580 }, via: [{ u: -350, v: 850 }] },
          { of: 'guitar', at: { u: -100, v: 1650 } },
          { of: 'vocal', at: { u: 400, v: -1450 } },
        ],
      },
    },
  },
};
