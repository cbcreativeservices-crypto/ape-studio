/**
 * I05a COWBELL — the lesson's pages as DATA (blueprint §7). Words from the
 * owner's lesson (docs/labs/miking/source_text/Cowbell-Miking-Technique-
 * Research.txt, "L<n>" in COMMENTS only) with the fixes in CORRECTIONS_LOG.md
 * (CB-xx) applied. OWNER RULING 2026-10-04: starting points; no source,
 * brand or model in learner text; no badges; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupTask, Symptom } from '../../engine/model/types.ts';
import { BRAND_REASON, cardioidNull, CLEAR_REASON, contactSymptom, feedbackSymptom, firstNotch, gainCheck, hearingCheck, louderIsNotBetter, monoSymptom, moveRemovesDelay, noPhantom, PEAK_REASON, polarityKeepsDelay, POWER_REASON, quickHearing, setupOrder, slowMeter, TECH_REASON, type SpWords } from '../shared/smallperc/commonItems.ts';
import type { SpLesson } from '../shared/smallperc/family.ts';
import { STAGE_THINGS, stageItems, standingWedges } from '../shared/smallperc/stage.ts';
import { BELL_MODEL } from './geometry.ts';
import { BELL_ZONES } from './model.ts';
import { BELL_COPY } from './copy.ts';

const W: SpWords = { p: 'bell', the: 'the cowbell', a: 'a cowbell', noun: 'cowbell', player: 'player', loudest: 'the hardest hit' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the cowbell',
    goal: 'Get to know the cowbell — what it is, where you meet it, what it does in the music and how it is played — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A struck steel box, open at the mouth: the whole body rings. Mounted it stays put while the stick moves around it; handheld it moves, and the grip damps it.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a stick stroke becomes sound — the attack, the walls flexing, the ring — and what a mute changes.',
    credit: { scenarios: ['bell.snd.1', 'bell.snd.2', 'bell.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'The stick’s contact is the attack; the steel walls ring on — the sustain — and the whole body sends out sound, not only the mouth. A mute shortens the ring and can lower the pitch.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the cowbell sits — on a kit or a percussion rig, under overheads, by loud neighbors — and what to do before you place any mic.',
    credit: { scenarios: ['bell.set.1', 'bell.set.hear', 'bell.set.2'], note: 'Answer the three checks.' },
    takeaway: 'Mark every stick path, choose the bell and any mute first, and keep hands out of an active striking area. Protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the cowbell by its properties — pattern, power, size and how it handles hard peaks — not by its brand.',
    credit: { scenarios: ['bell.mic.1', 'bell.mic.peak', 'bell.mic.power', 'bell.mic.stage', 'bell.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A cardioid dynamic or condenser can work; a compact directional mic on a secure mount suits a kit. Watch the input’s headroom on the hardest hits.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — about 20–40 cm from the side or the top of the bell — with the stick’s whole path clear, and see what each view changes.',
    credit: { scenarios: ['bell.place.1', 'bell.place.2', 'bell.place.3', 'bell.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'A side or top view, 20–40 cm from the bell, outside every stroke and rebound. Move the mic, not the player’s stroke.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern rejects a loud unwanted source — and decide between the overheads and a spot.',
    credit: { scenarios: ['bell.ctx.1', 'bell.ctx.2', 'bell.ctx.studio', 'bell.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the downstage wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Listen to the overheads first. Add a spot only if it hears clearly more bell than spill. Use the mic’s real pattern to aim its nulls. Never fix a buried bell by turning up the monitor.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See how a bell spot and the overheads interact — arrival times, comb-filter notches, and what polarity does and does not change.',
    credit: { scenarios: ['bell.two.1', 'bell.two.2', 'bell.two.3', 'bell.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The spot and the overheads hear the bell at different times. Flipping polarity turns the signal upside down; it does not remove a delay. Check in mono.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Tell the bell’s own ring from mount buzz and from electronic distortion; find the stage that overloads; move the mic to separate the bell from other sounds before you use EQ.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one spot in the right order, choose and justify a setup for each of two briefs, and say when a spot is worth it at all.',
    credit: { scenarios: ['bell.prac.order', 'bell.prac.gain', 'bell.prac.setup1', 'bell.prac.setup2', 'bell.prac.3', 'bell.mix.1', 'bell.mix.2', 'bell.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional.' },
    takeaway: 'To pass, choose a safe, useful position, explain overhead versus spot, tell ring from buzz and from distortion, and fix a live separation or feedback problem without more gain. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson refs (comments only): snd L9-L12 · set L9-L12, L58-L60 · mic L20-L27 ·
 * place L18-L27 · ctx L43-L51 · two L39-L41 · prac L64-L72. */
const scenarios: MikingScenario[] = [
  {
    id: 'bell.snd.1',
    page: 'sound',
    prompt: 'Where does a cowbell’s sound leave the instrument?',
    options: ['From the whole steel body — walls and mouth', 'Only from the mouth, like the bell of a trumpet', 'Only from the spot where the stick struck it'],
    correct: 'From the whole steel body — walls and mouth',
    explain: 'The whole metal body rings after the strike; the shape of the mouth and any damping both make a difference, but the mouth does not work like a trumpet’s bell.',
    why: {
      'Only from the mouth, like the bell of a trumpet': 'A cowbell is struck metal, not a horn: the walls send out sound too.',
      'Only from the spot where the stick struck it': 'The strike starts the ring; the whole body then vibrates.',
    },
  },
  {
    id: 'bell.snd.2',
    page: 'sound',
    prompt: 'A large magnetic mute goes on the bell. What tends to change?',
    options: ['A shorter ring — and the pitch goes a little lower', 'Only the attack, with the ring left exactly as it was', 'A longer ring, because the magnet adds steel to it'],
    correct: 'A shorter ring — and the pitch goes a little lower',
    explain: 'A small mute takes the edge off; a large mute muffles the sustain and lowers the pitch. Any mute must stay secure and clear of the stick.',
    why: {
      'Only the attack, with the ring left exactly as it was': 'A mute damps the walls, so the ring gets shorter too.',
      'A longer ring, because the magnet adds steel to it': 'The mute damps the walls; the ring gets shorter.',
    },
  },
  {
    id: 'bell.snd.3',
    page: 'sound',
    prompt: 'A bell is sold as “tuned to G”. What does that tell you?',
    options: ['Little: it is a product description, not a pure tone', 'That the bell sounds a single pure G, like a sine wave', 'That the mic should be tuned to G as well, to match it'],
    correct: 'Little: it is a product description, not a pure tone',
    explain: 'A pitch name describes the bell as sold; struck metal makes many frequencies at once. Listen to the actual bell.',
    why: {
      'That the bell sounds a single pure G, like a sine wave': 'Struck steel rings with many frequencies; the name is a description.',
      'That the mic should be tuned to G as well, to match it': 'Mics are not tuned; the bell’s description does not change the mic.',
    },
  },
  {
    id: 'bell.set.1',
    page: 'setting',
    prompt: 'Before you place a cowbell mic, what do you mark?',
    options: ['Every stick path, rebound and fill near the bell', 'The bell at rest, since a mounted bell stays put', 'Only the main strike point the player uses most'],
    correct: 'Every stick path, rebound and fill near the bell',
    explain: 'The stick, not the bell, sets the minimum clearance: strike points, fills, rebound and hands crossing over. Never put a mic where a stick could hit it.',
    why: {
      'The bell at rest, since a mounted bell stays put': 'The bell stays put; the stick moves around it — that sets the clearance.',
      'Only the main strike point the player uses most': 'Fills and rebounds reach farther than the main strike.',
    },
  },
  hearingCheck(W),
  {
    id: 'bell.set.2',
    page: 'setting',
    prompt: 'The ring covers the next note. What do you try first?',
    options: ['Check the bell and the mount, then try a secure mute', 'A gate on the channel, set to cut the ring short each time', 'Ask the player to hit it much more softly'],
    correct: 'Check the bell and the mount, then try a secure mute',
    explain: 'Is it the bell’s own sustain or a vibrating mount? Inspect the hardware; try a compatible, secure mute or a different bell before you add any processing.',
    why: {
      'A gate on the channel, set to cut the ring short each time': 'Check the bell and the mount before you add processing. The other open mics still pick up the long ring.',
      'Ask the player to hit it much more softly': 'How hard the player hits is part of the music. Change the bell or mute it instead.',
    },
  },
  {
    id: 'bell.mic.1',
    page: 'microphone',
    prompt: 'Should the mic point straight into the mouth for the fullest sound?',
    options: ['Not necessarily: the whole body rings — compare views', 'Yes — the mouth is where all of the sound comes out', 'Yes — but only with a condenser mic, not a dynamic'],
    correct: 'Not necessarily: the whole body rings — compare views',
    explain: 'Do not assume a mic pointed into the mouth sounds fuller or brighter. Compare a side and a top view at matched level.',
    why: {
      'Yes — the mouth is where all of the sound comes out': 'The walls send out sound too; aiming at the mouth is only one of several choices.',
      'Yes — but only with a condenser mic, not a dynamic': 'The mic type does not tell you where to aim. Compare the views by ear.',
    },
  },
  slowMeter(W, 'microphone', 'bell.mic.peak'),
  noPhantom(W),
  {
    id: 'bell.mic.stage',
    page: 'microphone',
    prompt: 'At a live show, what kind of spot mic suits a cowbell mounted on a drum kit?',
    options: ['A compact directional mic, secure, not touching the bell', 'A large omni hung over the whole kit to catch the bell', 'A clip pressed against the bell’s side to catch its ring'],
    correct: 'A compact directional mic, secure, not touching the bell',
    explain: 'Use a dedicated compact directional mic on a secure stand or clamp that does not get in the way of playing or pass on mechanical noise.',
    why: {
      'A large omni hung over the whole kit to catch the bell': 'An omni over a kit hears everything as much as the bell.',
      'A clip pressed against the bell’s side to catch its ring': 'Touching the bell damps it and transmits knocks; keep the mic and its mount off the bell.',
    },
  },
  {
    id: 'bell.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Close to the bell, a mic hears the attack strongly. Why?',
    options: ['The stick’s contact is the attack, right at the bell', 'The mouth focuses the attack toward a close mic in front', 'The ring gets louder the closer the mic comes to the bell'],
    correct: 'The stick’s contact is the attack, right at the bell',
    explain: 'The attack starts where the stick strikes; up close, the mic hears it more strongly than the ring and the room.',
    why: {
      'The mouth focuses the attack toward a close mic in front': 'It is not a horn; the attack comes from the strike.',
      'The ring gets louder the closer the mic comes to the bell': 'Everything gets louder as the mic moves closer. What changes is the balance between the attack and the ring.',
    },
  },
  {
    id: 'bell.place.1',
    page: 'placement',
    prompt: 'The starting point is 20–40 cm. Why is 20 cm not automatically safe?',
    options: ['The stick’s path and rebound may reach that close', 'Twenty centimeters is too far away for a cowbell spot', 'The bell’s ring overloads a mic placed within 20 cm of it'],
    correct: 'The stick’s path and rebound may reach that close',
    explain: 'One general tip for percussion is a gap of about 30 cm or more. At 20 cm the mic is closer than that and may sit in some stick paths. The stick’s path sets the minimum gap.',
    why: {
      'Twenty centimeters is too far away for a cowbell spot': 'It is a close spot; the question is the stick’s reach.',
      'The bell’s ring overloads a mic placed within 20 cm of it': 'Overload depends on the mic and the hit; clearance is the issue here.',
    },
  },
  {
    id: 'bell.place.2',
    page: 'placement',
    prompt: 'The spot hears more cymbal than bell. What do you change first?',
    options: ['The mic’s position and aim relative to bell and cymbal', 'An EQ cut on the cymbal’s frequencies in the bell spot', 'The overall gain on the spot, turned up for the bell'],
    correct: 'The mic’s position and aim relative to bell and cymbal',
    explain: 'Move and aim the mic so the bell is closer to it than the cymbal, and the cymbal sits where the pattern rejects; EQ cannot separate them in one mic.',
    why: {
      'An EQ cut on the cymbal’s frequencies in the bell spot': 'Bell and cymbal overlap; EQ cannot separate them.',
      'The overall gain on the spot, turned up for the bell': 'Gain raises the cymbal spill equally.',
    },
  },
  {
    id: 'bell.place.3',
    page: 'placement',
    prompt: 'The bell is painfully sharp in the spot. What could you try?',
    options: ['More distance, another safe angle, or a mute', 'Move the mic into the mouth to soften it', 'Ask the player to hit with the stick’s shoulder'],
    correct: 'More distance, another safe angle, or a mute',
    explain: 'Try a little more distance, a different safe angle, or a bell, beater or mute that fits the part — move the mic, not the stroke.',
    why: {
      'Move the mic into the mouth to soften it': 'Moving the mic into the mouth does not soften the sound, and the stick works there.',
      'Ask the player to hit with the stick’s shoulder': 'The player chooses the stroke. Move the mic or change the bell instead.',
    },
  },
  {
    id: 'bell.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · The handheld bell sounds different from the mounted one. Why?',
    options: ['The grip damps it, and the bell now moves', 'Held bells are made of a different metal', 'The stick strikes softer when the bell is held'],
    correct: 'The grip damps it, and the bell now moves',
    explain: 'Holding the bell by hand changes its position and its damping. Place the mic for the bell’s whole range of movement, as you would for any moving source.',
    why: {
      'Held bells are made of a different metal': 'The same bell can be held or mounted; the grip changes it.',
      'The stick strikes softer when the bell is held': 'The touch may vary; the grip’s damping and the motion are the point.',
    },
  },
  {
    id: 'bell.ctx.1',
    page: 'context',
    prompt: 'Live, the kit overheads already hear the bell. When is a spot worth adding?',
    options: ['When the bell needs its own level and is louder than the spill', 'As a habit, so the bell has its own fader for the show', 'When the overheads have been turned down for the cymbals'],
    correct: 'When the bell needs its own level and is louder than the spill',
    explain: 'A spot is worth another open mic only if it hears clearly more bell than snare and cymbal spill.',
    why: {
      'As a habit, so the bell has its own fader for the show': 'An unneeded spot adds spill, and it hears the bell at a different time from the overheads.',
      'When the overheads have been turned down for the cymbals': 'That changes the mix, not whether the spot hears the bell cleanly.',
    },
  },
  {
    id: 'bell.ctx.2',
    page: 'context',
    prompt: 'The bell is buried in the live mix. Will turning up the player’s wedge fix it?',
    options: ['No — the bell is already loud beside the player', 'Yes — the player needs more of the bell to play it', 'Yes — a louder wedge pushes the bell into the PA'],
    correct: 'No — the bell is already loud beside the player',
    explain: 'Avoid making the monitor louder just to hear a bell that is already acoustically loud near the performer — it adds spill and feedback risk.',
    why: {
      'Yes — the player needs more of the bell to play it': 'The bell is right at the player’s ear; a louder wedge adds spill.',
      'Yes — a louder wedge pushes the bell into the PA': 'A louder wedge gets into every open mic. That risks feedback; it does not bring out the bell.',
    },
  },
  {
    id: 'bell.ctx.studio',
    page: 'context',
    prompt: 'A solo bell overdub in a quiet room. What does a farther mic add?',
    options: ['More of the natural decay and the room', 'More attack, because the mic is out of the way', 'Nothing: distance does not change a cowbell'],
    correct: 'More of the natural decay and the room',
    explain: 'In a quiet room a farther mic includes more decay and room; in a noisy room a closer one helps, as long as it stays clear of the stick.',
    why: {
      'More attack, because the mic is out of the way': 'A mic farther away tends to hear a softer attack and more of the room.',
      'Nothing: distance does not change a cowbell': 'Distance changes the direct-to-room balance.',
    },
  },
  {
    id: 'bell.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · A stand clamp buzzes on the hardest hits. Is it the bell’s ring?',
    options: ['No — check the mount; tighten or isolate it', 'Yes — a cowbell rings with a buzz on hard hits', 'Yes — and a gate will remove it cleanly'],
    correct: 'No — check the mount; tighten or isolate it',
    explain: 'A well-secured mount may pass vibration; an unstable clamp may buzz or shift. Distinguish ring from mount buzz before processing.',
    why: {
      'Yes — a cowbell rings with a buzz on hard hits': 'The bell rings; a buzz is usually loose hardware.',
      'Yes — and a gate will remove it cleanly': 'The buzz comes with the hits, so a gate opens for it too; fix the mount.',
    },
  },
  polarityKeepsDelay(W),
  firstNotch(W),
  {
    id: 'bell.two.3',
    page: 'twoMic',
    prompt: 'Adding the bell spot makes the kit sound hollow. What do you check?',
    options: ['The spot with the overheads, together, in mono', 'The spot alone, soloed, at a high level', 'The overheads alone, since they hear everything'],
    correct: 'The spot with the overheads, together, in mono',
    explain: 'Combine the spot with the other mics and check in mono; adjust distance, angle or balance.',
    why: {
      'The spot alone, soloed, at a high level': 'Soloed, the spot hides how it combines with the other mics.',
      'The overheads alone, since they hear everything': 'The problem appears when the mics are combined, so listen to them together.',
    },
  },
  louderIsNotBetter(W),
  gainCheck(W),
  {
    id: 'bell.prac.3',
    page: 'practice',
    prompt: 'What justifies a cowbell spot on a full kit?',
    options: ['The overheads cannot lift the bell without the cymbals', 'Each instrument on a kit should have its own close mic', 'The bell is the loudest instrument on the whole stage'],
    correct: 'The overheads cannot lift the bell without the cymbals',
    explain: 'A spot is valuable when the overheads cannot bring the bell forward without raising the cymbals too.',
    why: {
      'Each instrument on a kit should have its own close mic': 'Each mic adds spill, so add one only when you need it.',
      'The bell is the loudest instrument on the whole stage': 'A loud bell may not need a spot; what matters is whether you can set its level by itself.',
    },
  },
  {
    id: 'bell.mix.1',
    page: 'practice',
    prompt: 'A starting point says “20–40 cm”. What else do you need before placing the mic?',
    options: ['The stick’s whole path, and which view you want', 'The bell’s brand, so the number fits its size', 'Nothing more: the number already says where it goes'],
    correct: 'The stick’s whole path, and which view you want',
    explain: 'The distance is from the bell; the stick’s path sets the clearance, and the side or top view sets the balance.',
    why: {
      'The bell’s brand, so the number fits its size': 'The brand does not change the clearance or the view.',
      'Nothing more: the number already says where it goes': 'A distance means nothing without the stick’s path and the aim.',
    },
  },
  cardioidNull(W),
  moveRemovesDelay(W),
];

const symptoms: Symptom[] = [
  {
    id: 'bell.s.sharp',
    observation: 'The metallic strike is painfully prominent',
    firstChecks: 'The bell and beater, or a very close mic?',
    options: ['The bell, the beater and how close the mic is', 'A deep EQ cut at the attack’s frequency', 'Ask the player to play the part much softer'],
    correct: 'The bell, the beater and how close the mic is',
    explain: 'Try another bell or beater, a greater safe distance or another angle; check the monitoring level too.',
    why: {
      'A deep EQ cut at the attack’s frequency': 'EQ after the fact dulls the ring too; start at the source.',
      'Ask the player to play the part much softer': 'The player’s touch is part of the music; change the bell or the mic.',
    },
  },
  {
    id: 'bell.s.ring',
    observation: 'The ring covers the following notes',
    firstChecks: 'Is the bell inherently sustained, or is the mount vibrating?',
    options: ['The bell itself, then the mount, then a mute', 'A gate set to close the channel between the notes', 'Turn the bell spot down in the mix'],
    correct: 'The bell itself, then the mount, then a mute',
    explain: 'Inspect the hardware; try a compatible, secure mute or a different bell.',
    why: {
      'A gate set to close the channel between the notes': 'The ring is in the room and other mics too; fix it at the bell.',
      'Turn the bell spot down in the mix': 'The overheads still carry the ring.',
    },
  },
  {
    id: 'bell.s.spill',
    observation: 'The spot mostly contains snare and cymbals',
    firstChecks: 'Is the bell farther from the mic than the competing source, or off axis?',
    options: ['The bell’s distance and angle against the louder source', 'An EQ cut on the snare’s crack in the bell spot', 'More gain on the spot until the bell comes through'],
    correct: 'The bell’s distance and angle against the louder source',
    explain: 'Move or aim the spot — or the bell — for better separation; maybe the overheads are already enough.',
    why: {
      'An EQ cut on the snare’s crack in the bell spot': 'EQ cannot cleanly separate sources that share a range in one mic.',
      'More gain on the spot until the bell comes through': 'Gain raises the spill with the bell.',
    },
  },
  {
    id: 'bell.s.dist',
    observation: 'Distortion on the loud hits',
    firstChecks: 'Where is it clipping — the mic, the preamp or later? Or is it hardware buzz?',
    options: ['Find the stage that clips — or a buzzing mount', 'Pull the channel fader down a little on the loud hits', 'Swap the player’s stick for a softer one'],
    correct: 'Find the stage that clips — or a buzzing mount',
    explain: 'Test the stages, restore headroom or engage a pad where the overload occurs; do not treat hardware buzz as clipping.',
    why: {
      'Pull the channel fader down a little on the loud hits': 'The fader comes after the overload, so it cannot remove the distortion.',
      'Swap the player’s stick for a softer one': 'The player chooses the stick; find where the signal overloads.',
    },
  },
  feedbackSymptom(W),
  monoSymptom(W),
  contactSymptom(W),
];

const DOC = { id: 'r.doc', label: 'It starts about 20–40 cm from the side or the top of the bell, outside the stick’s path', role: 'required' as const, feedback: 'Say what it is measured from — and that the stick sets the clearance.' };

const setupTasks: SetupTask[] = [
  {
    id: 'bell.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A studio overdub: one mounted cowbell, struck with a stick, a quiet room. Phantom power is available.',
    setups: [
      { id: 'a', label: 'Small condenser about 30 cm from the side, level with the bell', ok: true, power: 'phantom', feedback: 'This is a side view from outside the stick’s path. The mic needs phantom power, which this channel has.' },
      { id: 'b', label: 'Small dynamic about 30 cm above and in front, looking down', ok: true, power: 'none', feedback: 'A top view, clear of the stick’s rise; a dynamic needs no power.' },
      { id: 'c', label: 'A mic 8 cm in front of the mouth, where the stick works', ok: false, power: 'phantom', feedback: 'Inside the stick’s path: a stick could hit the mic there.' },
      { id: 'd', label: 'A clip pressed against the bell’s side', ok: false, power: 'phantom', feedback: 'Touching the bell damps it and transmits knocks.' },
      { id: 'e', label: 'Ask the player to strike only the bell’s far edge', ok: false, power: 'none', feedback: 'Where the player strikes is part of the music; place the mic to suit it.' },
    ],
    reasons: [DOC, CLEAR_REASON, POWER_REASON, PEAK_REASON, BRAND_REASON, TECH_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a side or top view measured from the bell, outside the stick’s path, and power that matches the mic.',
  },
  {
    id: 'bell.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud live show: a cowbell clamped on a drum kit, overheads up. The spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Overheads only — check the bell sits well in them', ok: true, power: 'none', feedback: 'Fair if the overheads carry it in balance: no extra open mic.' },
      { id: 'b', label: 'A compact dynamic on a secure stand, outside the stick’s path, a null toward the wedge', ok: true, power: 'none', feedback: 'A dedicated spot; a dynamic needs no phantom. Check its spill with the full kit.' },
      { id: 'c', label: 'A condenser spot on the bell', ok: false, power: 'phantom', feedback: 'This input has no phantom power, and this condenser needs it.' },
      { id: 'd', label: 'A spot clamped to the bell’s own mount, touching it', ok: false, power: 'none', feedback: 'It would pass every knock and may swing into the stick’s path.' },
      { id: 'e', label: 'Turn the wedge up so the drummer hears the bell', ok: false, power: 'none', feedback: 'The bell is already loud beside the drummer; a louder wedge means more spill.' },
    ],
    reasons: [{ id: 'r.doc', label: 'It accounts for the overheads and the stick’s path', role: 'required', feedback: 'Say whether the overheads already carry it — and how the spot stays clear.' }, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Fewer open mics keep spill and feedback down', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, TECH_REASON],
    explain: 'Two setups pass. What counts is the reasoning: the overheads considered first, the stick’s path clear, and any added mic able to work without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: the stick strikes the bell’s top. Where will the sound leave the bell?', options: ['From the whole body', 'Only from the mouth', 'Only where it was struck'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch where the sound leaves the bell.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'At its sides (90°)', 'Off to one side of the rear'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: side view or top view — which hears more of the stick’s attack?', options: ['The top view', 'The side view', 'It depends on the bell'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge sits behind the mic and off to one side. Can a cardioid’s null reach it?', options: ['Yes — with a tilt of the mic', 'No — only a tighter pattern’s null can', 'It is already in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'bell.q.1',
    covers: 'instrument',
    prompt: 'What is a cowbell, as an instrument?',
    options: ['A struck metal idiophone: its whole body vibrates', 'A small brass horn whose sound leaves only from its bell', 'A drum with a metal head stretched over a box'],
    correct: 'A struck metal idiophone: its whole body vibrates',
    explain: 'The metal body vibrates after the beater strikes it. “Bell” names the percussion instrument, not a trumpet’s bell.',
    why: {
      'A small brass horn whose sound leaves only from its bell': 'It is struck metal; it does not work like a brass horn.',
      'A drum with a metal head stretched over a box': 'There is no head: the steel body itself sounds.',
    },
  },
  {
    id: 'bell.q.2',
    covers: 'instrument',
    prompt: 'Mounted or handheld — what changes for a mic?',
    options: ['Held, the bell moves and the grip damps it', 'Nothing: the same bell sounds the same anywhere', 'Mounted, the bell is quieter because it is clamped'],
    correct: 'Held, the bell moves and the grip damps it',
    explain: 'A mounted bell stays put while the stick moves around it; held, its position and damping change.',
    why: {
      'Nothing: the same bell sounds the same anywhere': 'Grip, mount and motion all change what a mic hears.',
      'Mounted, the bell is quieter because it is clamped': 'The clamp holds the bell in place. A hand gripping the bell is what damps the ring.',
    },
  },
  {
    id: 'bell.q.3',
    covers: 'sound',
    prompt: 'What does a mute on a cowbell do?',
    options: ['Shortens the ring — a large mute lowers the pitch too', 'Makes the attack sharper and brighter at a close mic', 'Blocks the sound, which leaves only from the mouth'],
    correct: 'Shortens the ring — a large mute lowers the pitch too',
    explain: 'A cushion or magnet damps the walls and shortens the sustain; a large mute also lowers the pitch.',
    why: {
      'Makes the attack sharper and brighter at a close mic': 'A mute damps the ring; the attack comes from the stick’s contact.',
      'Blocks the sound, which leaves only from the mouth': 'The walls send out sound too; a mute damps them.',
    },
  },
  {
    id: 'bell.q.4',
    covers: 'sound',
    prompt: 'Where does the cowbell’s attack begin?',
    options: ['At the stick’s contact on the bell', 'Deep inside the mouth of the bell', 'At the clamp that holds it on the stand'],
    correct: 'At the stick’s contact on the bell',
    explain: 'The stick’s brief contact is the attack; the ring follows from the whole body.',
    why: {
      'Deep inside the mouth of the bell': 'The attack starts where the stick strikes.',
      'At the clamp that holds it on the stand': 'The clamp holds the bell. A loose clamp can rattle, but that is not the attack.',
    },
  },
  {
    id: 'bell.q.5',
    covers: 'setting',
    prompt: 'What sets the minimum gap for a mounted cowbell spot?',
    options: ['The stick’s full path, rebound and fills', 'The bell’s own size and its mouth width', 'The mic’s length, so it fits beside the bell'],
    correct: 'The stick’s full path, rebound and fills',
    explain: 'The stick, not the bell, defines the minimum safe clearance. Never put a mic where a stick could hit it.',
    why: {
      'The bell’s own size and its mouth width': 'The bell stays put; the stick moves around it.',
      'The mic’s length, so it fits beside the bell': 'A mic can fit beside the bell and still be in the stick’s path.',
    },
  },
  quickHearing(W),
];

export const I05A_LESSON: SpLesson = {
  id: 'I05a',
  labId: 'percussion',
  title: 'Cowbell',
  subtitle: 'Struck steel: overheads first, a spot outside the stick’s path, open or muted',
  noun: { one: 'cowbell', many: 'cowbells' },
  model: BELL_MODEL,
  micTypeIds: ['orchSdc', 'smallDynCard'],
  zones: BELL_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    setupOrder(W, { text: 'Watch every strike point, fill and rebound; mark the stick’s path', early: 'Start with the player and the music.' }, { text: 'Hear the overheads or area mic first: do they already carry the bell?', early: 'Hear what the existing mics give before you add one.' }),
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A struck idiophone (an instrument whose own body makes the sound): a tapered steel box, closed at one end and open at the mouth. After the stick strikes it, the whole metal body rings. (“Bell” here is the percussion instrument, not a trumpet’s bell.)', src: 'LESSON-COWBELL' },
    { title: 'WHERE YOU MEET IT', text: 'Clamped on drum kits and timbales rigs, or held in percussion sections, in Latin, rock and funk music — often under the kit’s overheads.', src: 'DPA-VET' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'A cutting pulse or accent with a ring after it. Bells are sold in different sizes and with pitch names; a mute shortens the ring for a tighter part.', src: 'MEINL-SCL70B' },
    { title: 'ITS SIZE', text: 'Common mountable bells are about 7 in long. This lab draws a 7 in bell; the sizes of its mouth and closed end are our drawing choices, not measurements.', src: 'MEINL-SCL70B' },
  ],
  sound: {
    stages: [
      { title: 'The stick strikes', text: 'The stick strikes the top near the mouth. Its brief contact is the ATTACK.' },
      { title: 'The walls flex', text: 'The steel walls flex — drawn here much larger than they really move — and spring back.' },
      { title: 'The body rings on', text: 'The whole body keeps ringing: the SUSTAIN. A loose clamp can buzz with it; a mute damps it.' },
      { title: 'Sound leaves the whole body', text: 'The sound leaves from the walls and the mouth together, not only the mouth. The shape of the mouth and any damping both make a difference, but a cowbell is not a horn.' },
    ],
    attack: 'The stick’s brief contact with the steel — sharper with a harder beater or a closer mic.',
    body: 'The walls ringing on after the strike: the sustain, shortened by a mute or a damping grip. These are tendencies: bells, mounts and players vary.',
    head: { diameterMm: 100, rods: 0, label: 'the bell', strikeSrc: 'LESSON-COWBELL' },
  },
  setting: {
    items: [
      { id: 'cowbell', label: 'the cowbell and its player', short: 'COWBELL', note: 'On a stand at the kit or the percussion rig — or held in the hand. This lesson shows it both ways.', prov: { kind: 'illustrative', reason: 'a typical layout; no source gives positions' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'kit', label: 'the drum kit and its overheads', short: 'KIT · OVERHEADS', note: 'Snare and cymbals a hand’s width from a kit bell; the overheads above may already carry it in balance.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL · MAIN PICKUP', scene: 'kit' },
      { id: 'perc', label: 'the timbales and percussion rig', short: 'PERCUSSION', note: 'Several bells may share a rig: use one shared directional mic or separate spots, and write down which bell a shared mic favors.', prov: { kind: 'illustrative', reason: 'a typical station layout' }, tag: 'STATIONS', scene: 'kit' },
      { id: 'amp', label: 'a guitar amp', short: 'AMP', note: 'Loud upstage: aim the bell spot’s rejection toward it where you can.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL', scene: 'kit' },
      { id: 'vocal', label: 'a singer’s microphone', short: 'VOCAL MIC', note: 'Another open mic: it hears the bell, bright and loud.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'ANOTHER MIC', scene: 'kit' },
      ...stageItems('the cowbell', 'Kit or percussion overheads may already carry the bell, along with the cymbals and a woodblock; add a spot only if the bell needs its own level.'),
    ],
    stage: 'LIVE: start with the overheads. If the bell needs a spot, add a compact directional mic on a secure mount. Place it so it hears clearly more bell than spill, with its null toward the wedge. Test it with the full kit.',
    studio: 'RECORDING: try a spot in two safe positions. In a quiet space, a farther mic adds decay and room. Mono is usually enough for one bell.',
  },
  diagnostic,
  practice: {
    task: 'Choose a safe, musically useful bell and mic position, explain overhead versus spot, tell the bell’s ring from mount buzz and from electronic distortion, and fix a live separation or feedback problem without more gain. With a real bell and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'bell', label: 'Bell, mount and any mute', kind: 'text' },
      { id: 'held', label: 'How it was played', kind: 'choice', choices: ['mounted', 'handheld'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser', 'dynamic', 'overheads only', 'other'] },
      { id: 'dist', label: 'Distances you tried (about 20 and 40 cm)', kind: 'text' },
      { id: 'stick', label: 'How close the stick came to the mic', kind: 'text' },
      { id: 'notes', label: 'What you heard (attack, decay, room, bleed)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The mouth (100 × 60 mm) and closed end (70 × 40 mm) sections of the 177.8 mm bell — drawing defaults.', dims: ['mouthW', 'mouthH', 'endW', 'endH'] },
    { text: 'The mounted height (h 1000), the stick’s rise (300 mm) and sector, the left hand’s grip and the player’s posture — drawing defaults and ILLUSTRATIVE.', dims: ['rise', 'mountH'] },
    { text: 'The 20–40 cm band is the lesson’s own audition range, measured from the bell’s center; its near end is closer than one general percussion tip of about 30 cm or more.', dims: [] },
  ],
  live: { wedges: standingWedges('the bell') },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every bell, mount, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: a 7 in cowbell mounted or held, the walls’ flex drawn as a shape, mic patterns and the two-mic comb filter as textbook shapes, and motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  copy: BELL_COPY,
  sp: {
    strikeTitle: 'Strike to sound',
    close: { side: { u0: -380, u1: 300, v0: -1300, v1: -760 }, top: { u0: -380, u1: 300, v0: -360, v1: 360 } },
    plan: {
      box: { u0: -2800, u1: 2700, v0: -2100, v1: 2300 },
      things: [
        { id: 'cowbell', kind: 'drums', u: 0, v: 0, scene: 'all' },
        { id: 'kit', kind: 'kit', u: -1650, v: 1000, scene: 'all' },
        { id: 'perc', kind: 'perc', u: -300, v: -1150, scene: 'all' },
        { id: 'amp', kind: 'amp', u: -2000, v: -1100, face: 0, scene: 'all' },
        { id: 'vocal', kind: 'micstand', u: 1150, v: 1350, scene: 'all' },
        ...STAGE_THINGS,
      ],
      cue: {
        wall: 'v1',
        hubAt: 1500,
        stations: [
          { of: 'cowbell', at: { u: -400, v: -640 }, via: [{ u: -700, v: -640 }] },
          { of: 'kit', at: { u: -2415, v: 1450 } },
          { of: 'vocal', at: { u: 300, v: 1350 } },
        ],
      },
    },
  },
};
