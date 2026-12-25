/**
 * A04a TUBA — the lesson's pages as DATA (blueprint §7). The words come from
 * the owner's lesson (docs/labs/miking/source_text/Tuba-Miking-Technique-
 * Research.txt), with the fixes logged in docs/labs/miking/CORRECTIONS_LOG.md
 * (LB-06, LB-07 and the family rows) applied — the unsourced ribbon-on-solo-
 * tuba example is dropped.
 *
 * OWNER RULING 2026-10-04 — learner-facing presentation: suggested starting
 * points, never dogma; no source, brand or model in learner text; no badges.
 * FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, clearReason, distortSymptom, docReason, feedbackFirst, gainCheck, hearingCheck, hearingDiag, hollowSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, superNull, type Words } from '../shared/lowbrass/lowBrassItems.ts';
import { TUBA_MODEL } from './geometry.ts';
import { TUBA_ZONES } from './model.ts';
import { TUBA_COPY } from './copy.ts';

const W: Words = { noun: 'tuba', player: 'tuba player', moving: 'the bell’s sway and the valve hand' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the tuba',
    goal: 'Get to know the tuba before you choose a microphone: what it is, where you meet it, what it does in the music, its parts from the mouthpiece to the bell, and which way its bell points.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The lips buzz; the air in a long, widening tube vibrates; the sound leaves from the bell — up on most concert tubas, to the front on some. Check where the bell points before anything else.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how buzzing lips become a tuba note — the pulse down the tube, the standing wave, the bell — and where the bell sends the sound.',
    credit: { scenarios: ['tu.snd.1', 'tu.snd.2', 'tu.snd.3'], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'Nearly all of the sound leaves from the bell. The lowest notes spread nearly all around; the attacks and upper overtones go where the bell points — up, or to the front. These are tendencies: tubas and rooms vary.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know the tuba’s surroundings: the player’s chair and support, the bell’s sway, the slides and the neighbors. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['tu.set.1', 'tu.set.2', 'tu.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The bell, the valve hand and the slides are the player’s space: no mic, boom or cable goes there, and a slide must never hold anything. Check where the bell points, listen to the lowest written note, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the tuba by its properties — pattern, low-end response, headroom, airflow and mount — not by its brand.',
    credit: { scenarios: ['tu.mic.1', 'tu.mic.2', 'tu.mic.3', 'tu.mic.4', 'tu.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A dynamic, a condenser or a ribbon can all work. Check that the mic and the channel keep the lowest written note, that the mic has headroom for the loudest phrase, and — for a ribbon — that it stays out of the bell’s air.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin: with the mic about two feet above an upward bell and aimed at the bell’s edge, or a foot or two from the bell and a little off its axis. Keep it clear of the bell’s sway. Then move the mic and see what changes.',
    credit: { scenarios: ['tu.place.1', 'tu.place.2', 'tu.place.3', 'tu.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, not a rule. Its distance is measured from a named part: the bell or the tuba. Aim across an upward bell, seldom down into it. Clearance comes first.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim a mic in front of a front bell so the mic’s rejection faces the player’s wedge — and know what a pattern cannot do in the lowest octaves, and when a close mic is not needed.',
    credit: { scenarios: ['tu.ctx.1', 'tu.ctx.2', 'tu.ctx.studio', 'tu.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear, off to each side. In the tuba’s lowest octaves, many patterns widen toward omni, so listen for sound from the subwoofers and the stage while the player is silent.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a close and a farther mic on one tuba can sound hollow together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: ['tu.two.1', 'tu.two.2', 'tu.two.3', 'tu.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics at different distances hear the tuba at different times: some frequencies cancel in the sum. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay. Judge the pair in mono, at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the likely causes first — a filter, the room, the distance, the stand, the gain stages and the mount — before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one tuba mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second mic.',
    credit: { scenarios: ['tu.prac.order', 'tu.prac.gain', 'tu.prac.setup1', 'tu.prac.setup2', 'tu.prac.3', 'tu.mix.1', 'tu.mix.2', 'tu.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real tuba.' },
    takeaway: 'To pass, first find out where the bell points. Keep safe clearance from the sway, the hands and the slides, make sure the lowest note comes through, leave headroom, give a reason for the mic’s pattern, and explain polarity versus delay correctly. Choosing by brand or by the brightest spot does not pass. More than one setup can pass.',
  },
};

/* THE CHECKS (lesson paragraphs in comments only): tu.snd.* ¶7-¶8; tu.set.*
 * ¶6, ¶10, ¶21; tu.mic.* ¶7-¶8, ¶12-¶14, ¶21; tu.place.* ¶11-¶12; tu.ctx.*
 * ¶16, ¶20-¶22; tu.two.* ¶17; tu.prac.* ¶10-¶14, ¶20-¶22. */
const scenarios: MikingScenario[] = [
  {
    id: 'tu.snd.1',
    page: 'sound',
    prompt: 'Which part of the tuba gives off almost all of its sound?',
    options: ['The bell’s opening, where the air column meets the room', 'The whole metal body, ringing like a large bell would', 'The valves, where the air is switched between the tubes'],
    correct: 'The bell’s opening, where the air column meets the room',
    explain: 'The air inside the tube vibrates; the sound escapes at the open end — the bell. The metal walls give off very little. That is why a close mic’s distance is read from the bell.',
    why: {
      'The whole metal body, ringing like a large bell would': 'The body’s metal moves very little. The air inside does the work, and the sound leaves at the bell.',
      'The valves, where the air is switched between the tubes': 'The valves only change the tube’s length. Close up they add mechanical noise, not the note.',
    },
  },
  {
    id: 'tu.snd.2',
    page: 'sound',
    prompt: 'A tuba with an upward bell plays a short, loud phrase. Where do its upper overtones mostly go?',
    options: ['Up, around the bell’s axis — toward the ceiling', 'Evenly all around, just like the lowest notes do', 'Straight out to the audience, past the player'],
    correct: 'Up, around the bell’s axis — toward the ceiling',
    explain: 'The higher the overtone, the more it follows the bell’s axis. An upward bell sends them up; the lowest notes spread nearly all around. A mic aimed across the bell’s edge catches some of each.',
    why: {
      'Evenly all around, just like the lowest notes do': 'Only the lowest notes spread nearly all around. The overtones follow the bell.',
      'Straight out to the audience, past the player': 'That is what a front bell does. An upward bell sends its overtones mostly up.',
    },
  },
  {
    id: 'tu.snd.3',
    page: 'sound',
    prompt: 'When you mic a low tuba note, why do its attack and upper harmonics matter?',
    options: ['They help listeners follow the low pitch in a mix', 'They are noise a good tuba mic is meant to remove', 'They matter only for the tuba’s highest notes'],
    correct: 'They help listeners follow the low pitch in a mix',
    explain: 'Among a kick drum, a bass guitar and other low brass, a low note is identified partly by its attack and upper harmonics. Keep them, without forcing a bright on-axis sound.',
    why: {
      'They are noise a good tuba mic is meant to remove': 'They are part of the note — and part of how a listener hears its pitch.',
      'They matter only for the tuba’s highest notes': 'They matter most for the LOW notes, whose fundamentals are hard to hear on their own.',
    },
  },
  hearingCheck('tu.set.1', W),
  {
    id: 'tu.set.2',
    page: 'setting',
    prompt: 'You need something to hold a mic near the tuba. Which is a safe choice?',
    options: ['A stable stand or boom of its own, clear of the sway', 'A tuning slide, which sticks out just where it is needed', 'The bell rim, with whichever trumpet clip happens to fit'],
    correct: 'A stable stand or boom of its own, clear of the sway',
    explain: 'Tuba slides bend easily and must never hold the instrument or a mic; use a bell clip only if its maker confirms it fits this bell. A stand of its own, outside the bell’s sway, is the safe default.',
    why: {
      'A tuning slide, which sticks out just where it is needed': 'Slides bend easily. Never use one as a handle or a mount.',
      'The bell rim, with whichever trumpet clip happens to fit': 'A trumpet clip that happens to fit may still not grip a tuba bell safely. The clip’s maker must confirm the fit for this bell.',
    },
  },
  {
    id: 'tu.set.3',
    page: 'setting',
    prompt: 'Before placing a mic, what do you find out first?',
    options: ['Which tuba it is and where its bell points while playing', 'Its brand, to look up the one correct mic position', 'Nothing: concert tubas all point their bells the same way'],
    correct: 'Which tuba it is and where its bell points while playing',
    explain: 'Tubas are not all the same shape: bells point up, to the front or — on older military tubas — back. Find out where the bell points in playing position, and whether the player uses a stand or support.',
    why: {
      'Its brand, to look up the one correct mic position': 'No brand sets a mic position. The bell’s direction and the player’s movement do.',
      'Nothing: concert tubas all point their bells the same way': 'Some concert tubas have a bell that points up, and some have one that points to the front. Look before you place.',
    },
  },
  {
    id: 'tu.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic close over the center of an upward bell tends to hear…',
    options: ['One small part of the bell, plus air and valve noise', 'The whole tuba and the room around it, evenly', 'The neighboring players more than the tuba right beneath it'],
    correct: 'One small part of the bell, plus air and valve noise',
    explain: 'A mic very close over the opening mostly hears one part of the large bell, plus the air stream and mechanical noise. A mic farther away, aimed across the edge, hears more of the whole tuba.',
    why: {
      'The whole tuba and the room around it, evenly': 'That is what a farther mic tends to hear. Up close, one region dominates.',
      'The neighboring players more than the tuba right beneath it': 'Close over the bell, the tuba is by far the loudest thing the mic hears.',
    },
  },
  {
    id: 'tu.mic.1',
    page: 'microphone',
    prompt: 'The tuba’s lowest notes sit far below most instruments’. What do you check?',
    options: ['That the mic and channel keep the lowest written note', 'Nothing: microphones all hear down to the lowest notes', 'That it is a kick-drum mic, since those are made for lows'],
    correct: 'That the mic and channel keep the lowest written note',
    explain: 'Mics and filters differ in the lows. Check the actual mic’s response and any low-cut filter with the lowest written note playing — a “kick mic” label is no promise of a good tuba sound.',
    why: {
      'Nothing: microphones all hear down to the lowest notes': 'Mics and filters differ at the bottom; a low-cut filter set from a frequency chart, not by ear, can thin the lowest note.',
      'That it is a kick-drum mic, since those are made for lows': 'A kick mic is shaped for a kick. Any suitable mic with the right response and headroom can be tried.',
    },
  },
  {
    id: 'tu.mic.2',
    page: 'microphone',
    prompt: 'A cardioid close to the bell makes the tuba sound huge but blurred. A likely reason?',
    options: ['Proximity effect: up close, a directional mic lifts the lows', 'Its omni pattern is collecting the room’s low end', 'The bell is too quiet up close, so the gain has been set far too high'],
    correct: 'Proximity effect: up close, a directional mic lifts the lows',
    explain: 'A directional mic lifts the low end as it gets close — it can make a line seem larger while blurring its articulation. Compare a spot a little farther away or more off axis, at matched level.',
    why: {
      'Its omni pattern is collecting the room’s low end': 'The mic in the question is a cardioid. Close-up bass lift is a directional mic’s proximity effect.',
      'The bell is too quiet up close, so the gain has been set far too high': 'Close to the bell the tuba is loud. The blur is the proximity lift, not the gain.',
    },
  },
  {
    id: 'tu.mic.3',
    page: 'microphone',
    prompt: 'You hang a ribbon right over an upward bell. What is the risk?',
    options: ['The stream of air from the bell can harm the ribbon', 'A ribbon cannot pick up the tuba’s low notes at all', 'Its figure-8 pattern will reject the tuba completely'],
    correct: 'The stream of air from the bell can harm the ribbon',
    explain: 'An upward bell blows air at a mic placed close over its opening, and a ribbon is delicate. Follow the ribbon maker’s guidance on airflow and mounting — and aim across the edge from a safe distance.',
    why: {
      'A ribbon cannot pick up the tuba’s low notes at all': 'Ribbons are used on low brass. The risk is the air, not the pitch.',
      'Its figure-8 pattern will reject the tuba completely': 'A figure-8 mic hears sound from behind as strongly as from the front; its nulls are at the sides.',
    },
  },
  {
    id: 'tu.mic.4',
    page: 'microphone',
    prompt: 'A clip’s maker confirms it fits this tuba’s bell, and the player agrees. Can you use it?',
    options: ['Yes — then check the cable, the finish and any clip noise', 'No — tubas can only be miked from a stand', 'No — clips are made for trumpets and trombones only'],
    correct: 'Yes — then check the cable, the finish and any clip noise',
    explain: 'A confirmed mount, fitted while the player holds the horn, can suit a player who turns the bell. Add strain relief, keep the cable away from the valves and the slides, and listen for clip noise.',
    why: {
      'No — tubas can only be miked from a stand': 'A stand is the safe default, not the only way. A confirmed mount is fine with the player’s agreement.',
      'No — clips are made for trumpets and trombones only': 'Some mounts are made for large bells. The question is whether the clip’s maker confirms that it fits THIS bell.',
    },
  },
  {
    id: 'tu.place.1',
    page: 'placement',
    prompt: 'A starting point reads “about 60 cm above the bell”. Your readout says 60 cm above the valves. Is your mic at that starting point?',
    options: ['Not necessarily — measure the distance from the bell', 'Yes: 60 cm is 60 cm, whatever part of the tuba it is read from', 'Yes, as long as the mic points down at the tuba'],
    correct: 'Not necessarily — measure the distance from the bell',
    explain: 'A distance means something only with the part it is measured from. The valves sit well below the bell’s rim — 60 cm above them is nowhere near 60 cm above the bell.',
    why: {
      'Yes: 60 cm is 60 cm, whatever part of the tuba it is read from': 'Same number, different place. The starting point is measured from the bell.',
      'Yes, as long as the mic points down at the tuba': 'Aim is a separate check. The distance is read from the part the starting point names.',
    },
  },
  {
    id: 'tu.place.2',
    page: 'placement',
    prompt: 'Your mic is about 60 cm above an upward bell, aimed at its edge, with the stand and boom clear of the bell’s sway. A sensible place to begin?',
    options: ['Yes — then compare a closer spot, a little off axis', 'No — lower it into the bell for the fullest sound', 'No — aim it straight down at the bell’s center'],
    correct: 'Yes — then compare a closer spot, a little off axis',
    explain: 'That is the above-the-bell starting point: open, rounded, with some room. From there, compare a closer view off the axis at matched level, and keep clear of the sway.',
    why: {
      'No — lower it into the bell for the fullest sound': 'A mic seldom goes into the bell: in there it hears one small part, the air stream and the valves — and it puts the instrument at risk.',
      'No — aim it straight down at the bell’s center': 'We suggest aiming at the edge. Straight down gives the most direct sound, but from only one small part of the bell.',
    },
  },
  {
    id: 'tu.place.3',
    page: 'placement',
    prompt: 'You move the mic from a spot off the bell’s axis toward the axis. What tends to change?',
    options: ['More attack and bite, less of the rounded sound', 'A softer, rounder tuba with more of the room', 'Only the level; the tone stays exactly the same'],
    correct: 'More attack and bite, less of the rounded sound',
    explain: 'Moving toward the axis tends to give more articulation and upper-harmonic bite; moving off axis tends to give a softer sound. Compare the two at matched level, with the whole phrase.',
    why: {
      'A softer, rounder tuba with more of the room': 'That is what moving off axis or farther tends to do.',
      'Only the level; the tone stays exactly the same': 'The bell makes the overtones directional: the angle changes the tone too.',
    },
  },
  {
    id: 'tu.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · For safety, what must a tuba mic, its boom and its cable stay clear of?',
    options: ['The bell’s sway, the valve hand and the slides', 'The music stand, so the player can read the part', 'The audience’s view of the tuba’s bright bell'],
    correct: 'The bell’s sway, the valve hand and the slides',
    explain: 'Clearance comes first: the bell moves as the player breathes and plays, the hands work the valves, and the slides and water keys stick out. Stop the player before you move anything.',
    why: {
      'The music stand, so the player can read the part': 'Sight lines matter, but safety is about what moves and what bends.',
      'The audience’s view of the tuba’s bright bell': 'The view matters less than anything that moves and could hit the stand.',
    },
  },
  feedbackFirst('tu.ctx.1', 'tuba'),
  superNull('tu.ctx.2', 'context', 'wedge'),
  {
    id: 'tu.ctx.studio',
    page: 'context',
    prompt: 'A featured tuba overdub in a good room. What could justify one farther mic and no close one?',
    options: ['The room adds size, and nothing needs separating', 'A close mic cannot capture a tuba’s lowest notes', 'Close tuba mics suit live work only, not studios'],
    correct: 'The room adds size, and nothing needs separating',
    explain: 'In a good room, a farther mic can carry the tuba’s size, its sustained lows and their decay. A close mic adds definition when a dense arrangement needs it.',
    why: {
      'A close mic cannot capture a tuba’s lowest notes': 'A close mic hears the lows well — often too well, with proximity lift. The question is what balance you want.',
      'Close tuba mics suit live work only, not studios': 'Close mics are used in studios too — for a dense arrangement, say. It depends on the goal.',
    },
  },
  {
    id: 'tu.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where do a tuba’s lowest notes spread?',
    options: ['Nearly all around, a little weaker away from the bell', 'Only straight along the bell’s axis, nowhere else', 'Only forward, toward the audience and the PA'],
    correct: 'Nearly all around, a little weaker away from the bell',
    explain: 'In the lowest octaves the tuba radiates nearly all around, and those are also the octaves where a mic’s pattern often rejects least. Expect the low end of the stage in an open tuba mic.',
    why: {
      'Only straight along the bell’s axis, nowhere else': 'That is the trend for the upper overtones. The lowest notes spread nearly all around.',
      'Only forward, toward the audience and the PA': 'The lowest notes spread nearly all around, toward the stage and the mics too.',
    },
  },
  {
    id: 'tu.two.1',
    page: 'twoMic',
    prompt: 'Why can a close and a farther mic on one tuba sound hollow together?',
    options: ['They hear it at different times, so some frequencies cancel', 'The farther mic inverts the sound on its way there, so it cancels', 'Two mics on one tuba cancel each other’s low end in the sum'],
    correct: 'They hear it at different times, so some frequencies cancel',
    explain: 'The farther mic hears each note a little later. When the two mics are summed, some frequencies arrive out of step and cancel, leaving a row of notches like the teeth of a comb. Move or rebalance a mic first, then check polarity at matched levels.',
    why: {
      'The farther mic inverts the sound on its way there, so it cancels': 'Distance delays a sound; it does not flip its polarity.',
      'Two mics on one tuba cancel each other’s low end in the sum': 'Cancellation depends on the delay and the levels: some frequencies dip, others add.',
    },
  },
  polarityDelay('tu.two.2'),
  matchedLevels('tu.two.3', 'tuba'),
  {
    id: 'tu.two.4',
    page: 'twoMic',
    prompt: 'A tuba spot under an orchestra’s main pair makes some notes hollow. What is the first move?',
    options: ['Move or rebalance the spot, then check it in mono', 'Delay the spot to the main pair, automatically', 'Flip the spot’s polarity and leave it flipped'],
    correct: 'Move or rebalance the spot, then check it in mono',
    explain: 'Hear the spot alone and with the main pair, in mono, at the real blend; move or rebalance it before reaching for delay or polarity — neither is an automatic fix.',
    why: {
      'Delay the spot to the main pair, automatically': 'Delay can help, but do not add it automatically: move or rebalance the spot first, and judge by ear.',
      'Flip the spot’s polarity and leave it flipped': 'Flipping polarity turns the signal upside down; it does not remove the delay behind the hollow notes.',
    },
  },
  gainCheck('tu.prac.gain', W),
  {
    id: 'tu.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second tuba channel?',
    options: ['The first works alone; the pair adds something and holds up in mono', 'Two channels give the mix engineer more options to choose from later on', 'The tuba needs more low end than one mic can give'],
    correct: 'The first works alone; the pair adds something and holds up in mono',
    explain: 'A second mic adds a different perspective, but also a delay. If the pair loses body, move or rebalance a mic and check polarity, or leave the second mic out.',
    why: {
      'Two channels give the mix engineer more options to choose from later on': 'More channels add spill, another cable and the need to check how the mics combine. A second mic should make the sound better.',
      'The tuba needs more low end than one mic can give': 'The low end depends on placement, the filter and the room — not on adding a mic.',
    },
  },
  {
    id: 'tu.mix.1',
    page: 'practice',
    prompt: 'A starting point reads “1–1.4 m in front of the tuba”. What is it measured from?',
    options: ['The tuba itself, in its playing position', 'The bell’s rim, where the sound leaves it', 'The player’s lips, at the mouthpiece'],
    correct: 'The tuba itself, in its playing position',
    explain: 'Always measure from the part the starting point names. The farther starting point is measured from the tuba; the closer ones from the bell — two places a long way apart on an upright tuba.',
    why: {
      'The bell’s rim, where the sound leaves it': 'That is where the closer starting points are measured from. This one names the tuba.',
      'The player’s lips, at the mouthpiece': 'Nothing is measured from the player’s face; the starting point names the tuba.',
    },
  },
  nullOnPaper('tu.mix.2', 'wedge'),
  removeDelay('tu.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'tu.sym.lowest',
    observation: 'The lowest note disappears',
    firstChecks: 'A filter, a room cancellation or the arrangement masking it: bypass the filter, hear the actual written note, then reposition or rebalance.',
    options: ['Bypass the filter, hear the note, then move or rebalance', 'Boost the lowest frequencies on the channel first', 'Swap to a kick-drum mic, since it is made for lows'],
    correct: 'Bypass the filter, hear the note, then move or rebalance',
    explain: 'A low-cut filter set from a frequency chart, a room that cancels a low note, or a bass guitar on the same note can each hide it. Find out which one it is before reaching for EQ.',
    why: {
      'Boost the lowest frequencies on the channel first': 'EQ cannot fully put back what a filter or a cancellation removed. Find the cause first.',
      'Swap to a kick-drum mic, since it is made for lows': 'A kick mic will not always suit a tuba; the cause is usually the filter, the room or the mix.',
    },
  },
  {
    id: 'tu.sym.boom',
    observation: 'Boomy but indistinct',
    firstChecks: 'Close proximity lift, or the room or the stand vibrating: compare a farther, off-axis view, and listen to the mic with the player silent and the stage playing.',
    options: ['Compare a farther, off-axis view; test with the player silent', 'Cut all of the low end until the boom goes away', 'Move the mic right over the bell’s center for a more focused sound'],
    correct: 'Compare a farther, off-axis view; test with the player silent',
    explain: 'A close directional mic lifts the lows, and stage or riser vibration can pass for tuba. Compare, and listen with the player silent — then reposition or isolate the stand before filtering.',
    why: {
      'Cut all of the low end until the boom goes away': 'A broad cut thins every note to fix a few. Find the cause.',
      'Move the mic right over the bell’s center for a more focused sound': 'Moving closer and on axis usually adds more proximity lift and more air and valve noise.',
    },
  },
  distortSymptom('tu.sym.distort'),
  {
    id: 'tu.sym.hit',
    observation: 'The bell hits the mic or the boom',
    firstChecks: 'The normal tilt, the player standing up, or the room to put a mute in the bell was missed: stop, and let the player steady the horn while the stand is moved.',
    options: ['Stop, and move the stand while the player steadies the horn', 'Ask the player to keep the tuba still for the show', 'Tape the boom to the bell so the two move together'],
    correct: 'Stop, and move the stand while the player steadies the horn',
    explain: 'The bell sways and tilts with playing. Stop, let the player hold the tuba safely, move the stand, and recheck the whole movement.',
    why: {
      'Ask the player to keep the tuba still for the show': 'Movement is part of playing. The mic gives way, not the player.',
      'Tape the boom to the bell so the two move together': 'Never put tape on the bell’s finish, and never tie a boom to the bell: it can pull the tuba.',
    },
  },
  {
    id: 'tu.sym.clip',
    observation: 'A clip slips or marks the bell',
    firstChecks: 'Remove it; confirm the exact mount for this bell with its maker, or use a stand.',
    options: ['Remove it; confirm the mount for this bell, or use a stand', 'Tighten the clip harder so that it cannot slip off the bell again', 'Pad it with tape and leave it in place for the show'],
    correct: 'Remove it; confirm the mount for this bell, or use a stand',
    explain: 'A clip that slips or leaves marks is not right for this bell. Take it off. Check that the maker confirms the fit and the finish protection, or use a stand.',
    why: {
      'Tighten the clip harder so that it cannot slip off the bell again': 'More force on a wrong clip risks the bell and its finish.',
      'Pad it with tape and leave it in place for the show': 'Tape does not make a wrong clip fit, and it does not belong on a valuable finish.',
    },
  },
  hollowSymptom('tu.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'tu.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic tuba setup in the order you would do them.',
    steps: [
      { text: 'Ask which tuba it is, where its bell points, and what the player will play', early: 'Start with the player and the instrument.' },
      { text: 'Hear the lowest written note, short notes and a loud phrase in the room', early: 'Listen before choosing a mic.' },
      { text: 'Choose the mic and a stand or boom (or a confirmed mount)', early: 'Choose once you know the bell and the sound.' },
      { text: 'With the player stopped, place the mic to suit this bell, clear of the sway', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower monitoring; then switch phantom on if needed', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set gain on the loudest real phrase; check any filter against the lowest note', early: 'Gain and filters come once the mic is connected and powered.' },
      { text: 'Compare distance and angle one change at a time, at matched levels', early: 'Compare only once the level is set safely.' },
      { text: 'Secure the stand and cable; recheck the player’s full movement', early: 'Secure it last, then watch the bell sway again.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring. If the mic is a ribbon, check its manual first. Set the gain with headroom for the loudest phrase, and check any filter against the lowest written note.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'tu.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A loud stage with a brass band and a drummer. One channel for a bell-up tuba; a sub-heavy PA.',
    setups: [
      { id: 'a', label: 'A small dynamic a foot or two from the bell, above and to the side, aimed across the opening', ok: true, power: 'none', feedback: 'A suggested starting point: close, directional, clear of the sway — check it with the player silent for subwoofer spill.' },
      { id: 'b', label: 'A mount its maker confirms for this bell, the cable kept clear of the valves and slides', ok: true, power: 'phantom', feedback: 'A suggested option when a confirmed mount exists: it moves with the bell.' },
      { id: 'c', label: 'A small condenser 1.2 m in front, for the whole tuba and the room', ok: false, power: 'phantom', feedback: 'A good studio view — on a loud stage it hears the band and the subwoofers more than the tuba.' },
      { id: 'd', label: 'A mic lowered into the bell, for the strongest signal', ok: false, power: 'none', feedback: 'Do not put a mic into the bell: in there it hears one small part of the sound plus the air stream and the valves, and it puts the tuba at risk.' },
      { id: 'e', label: 'A clip on a tuning slide, close to the valves', ok: false, power: 'phantom', feedback: 'Slides bend easily and must never hold anything. Close to the valves, the mic also picks up mechanical noise.' },
    ],
    reasons: [docReason('the bell'), clearReason('the bell’s sway, the valve hand and the slides'), POWER_REASON, { id: 'r.sub', label: 'With the player silent, I will listen for the PA’s low end in the mic', role: 'optional', feedback: 'A fair reason for a live show: in the lowest octaves, many patterns reject little.' }, BRAND_REASON('tuba'), LOUD_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point measured from the part it names, clearance from the bell and the hands, and the power the mic needs.',
  },
  {
    id: 'tu.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · Studio. A wind ensemble is recorded with a main pair already up; the producer wants a little more tuba definition.',
    setups: [
      { id: 'a', label: 'A small condenser about 60 cm above the bell, aimed at its edge, blended in under the main pair and checked in mono', ok: true, power: 'phantom', feedback: 'A suggested starting point used as a spot: open and rounded, turned up just enough.' },
      { id: 'b', label: 'A small dynamic a foot or two from the bell, off axis, at a modest level under the main pair', ok: true, power: 'none', feedback: 'A suggested starting point — closer and more defined; check it with the main pair in mono.' },
      { id: 'c', label: 'A spot on the bell’s axis, as close as it goes, with a big low boost', ok: false, power: 'none', feedback: 'That makes a supporting bass line sound far too big — and proximity already lifts the lows.' },
      { id: 'd', label: 'Delay the spot to the main pair and flip its polarity, as a matter of course', ok: false, power: 'phantom', feedback: 'Neither is an automatic fix: move or rebalance the spot first, then judge both in mono.' },
      { id: 'e', label: 'Turn the main pair up until the tuba is clear', ok: false, power: 'phantom', feedback: 'That raises everything else too. Definition needs a little direct tuba, not more of everything.' },
    ],
    reasons: [docReason('the bell'), clearReason('the bell’s sway, the valve hand and the neighbors'), POWER_REASON, { id: 'r.mono', label: 'I will turn it up gradually and check it with the main pair in mono', role: 'optional', feedback: 'A fair reason: a spot supports the main pair; it does not replace it.' }, BRAND_REASON('tuba'), { id: 'r.boost', label: 'A tuba spot needs a big low-end boost to work', role: 'wrong', feedback: 'Close directional spots already lift the lows. Keep the tuba in a supporting role.' }],
    explain: 'Two of these setups pass, each with one spot mic. What counts is the reasoning: a sensible starting point, clearance, the right power — and a spot that supports the main pair rather than pulling the tuba forward.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: where does a tuba’s sound leave the instrument?', options: ['From the bell’s opening', 'From the whole body at once', 'From the valves'], after: 'Now go EVENT by EVENT (or PLAY ONCE) and follow the sound from the lips to the bell.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move a mic from about 30 cm to about 60 cm from the bell. What changes?', options: ['More attack and valve noise', 'More of the whole tuba and the room', 'It depends on this tuba'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge is on the floor in front of the player. Where does a supercardioid facing back at a front bell reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'Where does nearly all of a tuba’s sound leave the instrument?',
    options: ['From the bell’s opening', 'From the whole metal body', 'From the four valves'],
    correct: 'From the bell’s opening',
    explain: 'The air in the tube vibrates, and the sound escapes at the bell; the metal itself gives off very little.',
    why: {
      'From the whole metal body': 'The metal moves very little. The sound leaves at the bell.',
      'From the four valves': 'The valves change the tube’s length; up close they add mechanical noise.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'Which way does a concert tuba’s bell point?',
    options: ['Up or to the front — it depends on the tuba', 'Only up, on concert and band tubas alike', 'Only forward, toward the audience'],
    correct: 'Up or to the front — it depends on the tuba',
    explain: 'Orchestral tubas usually point up; bell-front tubas, first made for early recording studios, point to the front; older military ones pointed back. Check where the bell points before placing a mic.',
    why: {
      'Only up, on concert and band tubas alike': 'Up is the usual orchestral form, but bell-front tubas are made too.',
      'Only forward, toward the audience': 'Front is one form; the usual concert tuba points up.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'What sets the air in the tuba vibrating?',
    options: ['The lips buzzing in the mouthpiece', 'The valves opening and closing quickly', 'The body ringing when it is blown'],
    correct: 'The lips buzzing in the mouthpiece',
    explain: 'The player’s lips buzz; the long air column rings, and the lips lock onto it.',
    why: {
      'The valves opening and closing quickly': 'The valves choose the tube’s length; they do not make the vibration.',
      'The body ringing when it is blown': 'The metal body gives off very little. The air inside does the work.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Where do the tuba’s lowest notes spread?',
    options: ['Nearly all around the player', 'Only along the bell’s own axis', 'Only toward the audience'],
    correct: 'Nearly all around the player',
    explain: 'The lowest notes spread nearly all around — a little weaker away from the bell. The overtones follow the bell.',
    why: {
      'Only along the bell’s own axis': 'That is the trend for the upper overtones, not the lowest notes.',
      'Only toward the audience': 'The lowest notes spread nearly all around, toward the stage too.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'Which of these may hold a mic near a tuba?',
    options: ['A stand of its own, clear of the sway', 'A tuning slide that sticks out nearby', 'A trumpet clip that happens to fit the rim'],
    correct: 'A stand of its own, clear of the sway',
    explain: 'Slides bend easily and must never hold anything; use a bell clip only if its maker confirms the fit. A stand of its own is the safe default.',
    why: {
      'A tuning slide that sticks out nearby': 'Slides bend easily. They must never hold the tuba or a mic.',
      'A trumpet clip that happens to fit the rim': 'The clip’s maker must confirm the fit for this bell. A trumpet clip that happens to fit is not enough.',
    },
  },
  hearingDiag('q.6', W),
];

const wedges: Wedge[] = [
  {
    id: 'wedge',
    label: 'the tuba player’s floor wedge, in front, facing back',
    short: 'WEDGE',
    p: { x: 1600, y: 0, z: 0 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'It is on the floor in front, facing back at the player. It is below and behind a mic that faces back at a front bell, so a pattern’s rejection can help here if you tilt the mic as well as turn it.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
  {
    id: 'side',
    label: 'another player’s wedge, off to the tuba player’s left',
    short: 'SIDE WEDGE',
    p: { x: 1250, y: 0, z: -1400 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'Off to one side, facing another player: well off the mic’s axis. In the lowest octaves, many patterns do not reject it much.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
];

export const A04A_LESSON: Lesson = {
  id: 'A04a',
  labId: 'winds',
  title: 'Tuba',
  subtitle: 'Bell up or bell front: above the bell, a little off to the side, or farther back',
  noun: { one: 'tuba', many: 'tubas' },
  model: TUBA_MODEL,
  micTypeIds: ['smallDynCard', 'sdcCard', 'lbRibbon', 'lbLdc'],
  zones: TUBA_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The tuba is the largest and lowest brass instrument, played by buzzing the lips into a large mouthpiece. Its long, widening tube is folded into a big body that rests on the player’s lap; three to six valves — piston or rotary, most under the right hand — add lengths of tube. Tubas are built in B♭, C, E♭ and F, and with the bell pointing up, to the front, or — on older military tubas — back.', src: 'Y-HUB-TUBA' },
    { title: 'WHERE YOU MEET IT', text: 'Orchestras, wind and brass bands, brass quintets, jazz and second-line bands (often on the sousaphone, which wraps around the player and has a bell that faces forward), film sessions and studio overdubs. This lesson covers one seated concert tuba, in the studio and live.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'It is the bass foundation: long notes under the ensemble, rhythmic bass lines, and now and then a featured solo. Its attacks and upper harmonics are what let a listener follow its low notes among a kick drum, a bass guitar or other low brass.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'A B♭ tuba has about 5.5 m of tube; this lab draws one with a 44 cm bell. Its lowest notes reach below 40 Hz, but the music being played, not a chart of the tuba’s range, decides the lowest note a mic must keep.', src: 'Y-YBB321' },
  ],
  sound: {
    stages: [
      { title: 'The lips buzz', text: 'The player’s lips, pressed into the large mouthpiece, buzz slowly and send puffs of air into the tube. The lower the note, the fewer puffs per second.' },
      { title: 'A pulse runs down the tube', text: 'Each puff sends a pressure pulse along the folded tube — about 5.5 m of it in a B♭ tuba. The valves add extra loops to lower the pitch.' },
      { title: 'The bell turns some of it back', text: 'At the flaring bell, much of the pulse turns back up the tube. Going back and forth, it sets up a standing wave in the air column, and the lips lock onto it — that holds the note’s pitch.' },
      {
        title: 'Sound leaves the bell',
        text: 'The sound that escapes comes out of the bell, which points up in this drawing. The lowest notes spread nearly all around; the attacks and upper overtones go mostly up, around the bell’s axis.',
        byVariant: { front: 'The sound that escapes comes out of the bell, which faces the audience in this drawing. The lowest notes spread nearly all around; the attacks and upper overtones go mostly forward, around the bell’s axis.' },
      },
    ],
    attack: 'The start of each note: the tongue releasing the air and the lips starting to buzz — the edge that tells a listener where a low note begins. It leaves the bell, so a mic nearer the bell’s axis tends to hear more of it.',
    body: 'The sustained note: the standing wave in the tube, the sound that leaves the bell, and the room’s low end. The lowest notes spread nearly all around; the overtones follow the bell’s axis. A mic farther away tends to hear more of the whole tuba and the room. These are tendencies: tubas vary.',
    head: { diameterMm: 0, rods: 0, label: 'the air column', strikeSrc: 'UNSW-BRASS' },
  },
  setting: {
    items: [
      { id: 'tuba', label: 'the tuba and the player', short: 'TUBA', note: 'The player sits facing the audience, with the tuba resting on the lap and leaning against them, the right hand on the valves and the bell beside the head. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'tuba/GEOMETRY_PROPOSAL.md (drawing defaults)' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'stand', label: 'the music stand', short: 'MUSIC STAND', note: 'In front of the player. The player must see the part and the conductor: a mic stand should not block that line.', prov: { kind: 'illustrative', reason: 'a typical seat' }, tag: 'SIGHT LINE', scene: 'kit' },
      { id: 'euph', label: 'a euphonium beside the tuba', short: 'EUPHONIUM', note: 'The euphonium often sits beside the tuba. A tuba mic hears it too — aim, pattern and distance decide how much.', prov: { kind: 'illustrative', reason: 'a typical band seating' }, tag: 'SPILL', scene: 'kit' },
      { id: 'wedge', label: 'the tuba player’s wedge', short: 'WEDGE', note: 'On a stage, a floor monitor in front of the player, facing back at them — loud, and close to a mic in front of a front bell.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'another player’s wedge', short: 'SIDE WEDGE', note: 'Off to one side, facing another player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience, the PA and its subwoofers', short: 'AUDIENCE · PA', note: 'The PA’s subwoofers put a lot of low end on stage — the very range a tuba mic is open to. Check the mic with the player silent.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'LOW END', scene: 'stage' },
      { id: 'main', label: 'a main pair for the ensemble', short: 'MAIN PAIR', note: 'In a studio recording of a group, a main pair hears the whole ensemble; a tuba mic is a spot that supports it.', prov: { kind: 'illustrative', reason: 'a generic main pair' }, tag: 'MAIN PAIR', scene: 'studio' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a studio there are no wedges; a good room brings out the tuba’s full size, but room modes (low frequencies the room itself makes louder or weaker) can make some of the tuba’s low notes uneven.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors feed the players, the PA (with its subwoofers) faces the audience, and the band reaches every open mic. On a loud stage, a close, aimed mic often makes sense. Check the lowest octaves with the player silent.',
    studio: 'STUDIO: no wedges, a room that may sound good, and time to try again whenever the player stops. A farther mic can pick up the full size of the tuba’s sound; in a group, a main pair may already do that.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic tuba setup for a given room, bell and performance, describe an alternative position, and explain what would justify a second mic. With a real tuba and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'bell', label: 'Bell direction (or sousaphone)', kind: 'choice', choices: ['up', 'front', 'back', 'sousaphone'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small dynamic, cardioid', 'small condenser', 'ribbon', 'large condenser', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance from the bell (or name the part you measured from)', kind: 'text' },
      { id: 'notes', label: 'What you heard, the lowest note included (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The tuba’s body: its height from the lowest bow to the bell (900 mm), the bows, branches, valve block and slides — drawing defaults; the 443 mm bell and the four top pistons are the sourced facts.', dims: [] },
    { text: 'The seated pose: the tuba on the lap leaning back, the bell beside the head on the player’s right, the right hand on the valves, the left on the body, the chair (seat 460 mm) — drawing defaults (LB-02).', dims: [] },
    { text: 'The front bell’s position (turned forward at head height) — a drawing default.', dims: [] },
    { text: 'The keep-outs: the bell’s opening (11 cm beyond the rim), the bell’s sway, the valve hand — illustrative.', dims: [] },
    { text: 'The farther view’s distance (1.0–1.4 m from the tuba) — no number in the lesson; the above-the-bell band drawn ±5 cm round 61 cm.', dims: [] },
    { text: 'The ribbon’s and the large condenser’s body sizes — drawing defaults.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every tuba, player and room is different: find the bell, move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one player in a typical posture, the bell and the hands’ space shown as areas to keep clear, mic patterns and the two-mic comb filter as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped, and only with their agreement.',
  copy: TUBA_COPY,
};
