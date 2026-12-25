/**
 * B10 SIDELINE AND POST-EVENT INTERVIEWS — the lesson's pages as DATA
 * (blueprint §7). The words come from the owner's lesson (docs/labs/miking/
 * source_text/B10-Sideline-and-Post-Event-Interviews-Miking-Technique.txt,
 * cited "L<n>" in COMMENTS only) with the fixes logged in docs/labs/miking/
 * CORRECTIONS_LOG.md ("L7B-G1") applied — the press releases behind refs
 * [5]/[6] kept internal (B10-01/02), no brand named, "you" for the learner
 * (R-07), and the safety lines exact and plain: never into play or a
 * medical, official, athlete or security route; approval before anything
 * goes on a person; lightning from the one sports safety card.
 *
 * The guest at the origin (frame V) with the reporter beside them, the SET-UP
 * as the variant (WHERE: SIDELINE / TWO HANDHELDS / POST-EVENT). OWNER RULING
 * 2026-10-04 — suggested starting points, never dogma; no source, brand or
 * model in learner text; no badges.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, clearReason, docReason, hearingCheck, hollowSymptom, polarityDelay, superNull, type Words } from '../shared/bowed/bowedItems.ts';
import { LOUD_VOICE, removeDelayVoice } from '../shared/broadcast/sportItems.ts';
import { B10_MODEL, FLOOR, PA_C } from './geometry.ts';
import { B10_ZONES } from './model.ts';
import { B10_COPY } from './copy.ts';

const W: Words = { noun: 'interview', player: 'guest', moving: 'the heads, the hands and the camera' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the interview and the place',
    goal: 'Get to know a sports interview — the guest and the reporter, where each voice leaves, the camera, the play area beyond the sideline, the exit route, the crowd and the PA — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'Two people speak, so the sound comes from two mouths. The handoff (moving the mic from one person to the other), the camera, the crowd, the wind and the approved area decide where a mic can go.',
  },
  sound: {
    title: 'Where the voices come from',
    goal: 'See where speech leaves each person, why one handheld needs to reach the speaking mouth before the answer starts, and what every open mic hears.',
    credit: { scenarios: ['b10.snd.1', 'b10.snd.2', 'b10.snd.3'], note: 'Answer the three checks.' },
    takeaway: 'Every distance is read from the lips. A mic left between two people hears both of them from too far away. Move the mic before the answer starts, and it catches the first words. Each open mic hears the other voice too — later and quieter.',
  },
  setting: {
    title: 'Before any mic',
    goal: 'Know where the sound of each interview mic is sent — the program, the recorder, the reporter’s earpiece — and what to settle before any mic goes up: the approved area, the exit, approval for a body mic, the weather.',
    credit: { scenarios: ['b10.set.1', 'b10.set.2', 'b10.set.3', 'b10.set.4'], note: 'Answer the four checks.' },
    takeaway: 'Plan the position before the handoff and keep every route clear. Ask before anything goes on a person. Check the sound in the real program, and never let the program play back to the guest on a loudspeaker near the open mics.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose an interview mic by how it will be used — a handheld moved between two people, a headset for a reporter who does this often, a body mic or a boom when there is time — and its pattern by the noise around it.',
    credit: { scenarios: ['b10.mic.1', 'b10.mic.2', 'b10.mic.3', 'b10.mic.4', 'b10.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'For a sudden sideline exchange, begin with a handheld that is easy to move. An omni forgives small aiming errors; a directional pattern needs careful aim. A headset keeps a steady distance from the reporter’s mouth, but not from the guest’s. No pattern makes up for distance.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — the handheld under about 15 cm from the speaking mouth, a little below the breath — then move it and see what changes.',
    credit: { scenarios: ['b10.place.1', 'b10.place.2', 'b10.place.3', 'b10.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of both people, inside each of two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, measured from the lips — not a rule. Keep the mic close to the speaking mouth, out of the breath, and clear of faces and the lens. The approved area and the exit come first.',
  },
  context: {
    title: 'Sideline or post-event',
    goal: 'Aim an interview handheld so its rejection faces the PA at the sideline — and know why a sudden sideline exchange and a scheduled post-event mark need different choices.',
    credit: { scenarios: ['b10.ctx.1', 'b10.ctx.2', 'b10.ctx.studio', 'b10.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the handheld (or change its pattern) until the PA sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'At the sideline, keep a handheld close to the speaking mouth, and turn its rejection toward the PA as far as you can while the mic still faces the mouth. At a post-event mark there is time for an approved body mic or a boom outside the frame.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why two open interview mics can make a voice sound hollow, how the difference in arrival time decides which frequencies cancel (the comb notches), and why each mic stays on its own channel.',
    credit: { scenarios: ['b10.two.1', 'b10.two.2', 'b10.two.3', 'b10.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Each voice also reaches the other mic, later and quieter, so some frequencies cancel when the two mics are mixed. Give each person a mic close to their own mouth, on its own channel, and turn the unused one down. Never leave a body mic and a handheld both open on one person by accident.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — where the mic is when the answer starts, the wind, the hand, the open mics, the radio path — before reaching for EQ or more gain.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up an interview in the right order, choose and justify a setup for a sudden sideline exchange and a scheduled post-event guest, and say what would justify a second mic.',
    credit: { scenarios: ['b10.prac.order', 'b10.prac.gain', 'b10.prac.setup1', 'b10.prac.setup2', 'b10.prac.3', 'b10.mix.1', 'b10.mix.2', 'b10.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The interview sheet is optional — it needs a real interview.' },
    takeaway: 'A good setup has a mic at the speaking mouth before the answer, a channel for each voice, a check of the sound in the real program and a fallback ready — all inside the approved area with the exit clear. Choosing by brand, using a long shotgun from far away or just turning up the signal does not pass.',
  },
};

/*
 * THE CHECKS. Lesson lines in comments only: b10.snd.* L12, L13, L27, L34 ·
 * b10.set.* L5, L6, L34 · b10.mic.* L12, L21, L28, L32 · b10.place.* L27,
 * L29, L34 · b10.ctx.* L5, L28, L31 · b10.two.* L15, L34 · b10.prac.* /
 * b10.mix.* L28, L32, L35–L43.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'b10.snd.1',
    page: 'sound',
    prompt: 'After the question the reporter leaves the mic halfway between the two mouths. What happens to the answer?',
    options: ['The guest sounds distant; the crowd rises with gain', 'Both voices are caught equally and clearly', 'The mic picks the louder voice and ignores the other'],
    correct: 'The guest sounds distant; the crowd rises with gain',
    explain: 'Halfway, the mic is far from both mouths: the guest’s voice is several dB quieter than with the mic at their mouth, and raising the gain raises the crowd with them.',
    why: {
      'Both voices are caught equally and clearly': 'Equally, perhaps — but both sound distant, with the crowd almost as loud.',
      'The mic picks the louder voice and ignores the other': 'A mic does not choose: it hears whatever reaches it, by distance and pattern.',
    },
  },
  {
    id: 'b10.snd.2',
    page: 'sound',
    prompt: 'When should the handheld reach the guest’s mouth?',
    options: ['Before the answer starts: move, then pause', 'Once the guest has said the first few words', 'At the end of the answer, ready to hand back'],
    correct: 'Before the answer starts: move, then pause',
    explain: 'Finish the question, move the mic, pause — the answer’s first words are caught close to the guest’s mouth. The first words of an answer are often the ones that matter.',
    why: {
      'Once the guest has said the first few words': 'Those first words are then heard from the reporter’s side, distant.',
      'At the end of the answer, ready to hand back': 'The whole answer would be distant. The mic goes to the guest before they speak.',
    },
  },
  {
    id: 'b10.snd.3',
    page: 'sound',
    prompt: 'The reporter’s headset and the guest’s handheld are both open. The guest answers. Where is the guest’s voice?',
    options: ['In both mics, the headset’s copy later and quieter', 'Only in the handheld, since that one is aimed at them', 'Mainly in the headset, as it sits nearer an ear'],
    correct: 'In both mics, the headset’s copy later and quieter',
    explain: 'Each voice reaches every open mic — its own first, the other later and quieter. Turn down the mic that is not in use.',
    why: {
      'Only in the handheld, since that one is aimed at them': 'Aiming a mic makes sound from some directions quieter, but the guest’s voice still reaches the reporter’s open mic.',
      'Mainly in the headset, as it sits nearer an ear': 'The headset is near the reporter’s mouth, not the guest’s.',
    },
  },
  hearingCheck('b10.set.1', W),
  {
    id: 'b10.set.2',
    page: 'setting',
    prompt: 'A body mic would sound better on the guest. What comes first?',
    options: ['The guest’s and the event’s approval', 'Clipping it on quickly before the shot', 'Asking the camera operator whether it shows'],
    correct: 'The guest’s and the event’s approval',
    explain: 'Use the event’s approval process before attaching anything to a person or a uniform, and never attach anything to regulated or protective gear.',
    why: {
      'Clipping it on quickly before the shot': 'Nothing goes on a person without their and the event’s approval.',
      'Asking the camera operator whether it shows': 'How it looks matters later; approval comes first.',
    },
  },
  {
    id: 'b10.set.3',
    page: 'setting',
    prompt: 'A better angle would mean standing in a medical route for a minute. What do you do?',
    options: ['Keep the route clear and work from where you are', 'Stand there briefly, just while play is stopped', 'Ask the guest to step into the route with you'],
    correct: 'Keep the route clear and work from where you are',
    explain: 'Never step into play or block a medical, official, athlete or security route to improve sound. Work inside the approved area.',
    why: {
      'Stand there briefly, just while play is stopped': 'A stoppage does not open a route to the crew.',
      'Ask the guest to step into the route with you': 'Moving the guest into a route blocks it just the same.',
    },
  },
  {
    id: 'b10.set.4',
    page: 'setting',
    prompt: 'The guest hears the program played back on a small loudspeaker beside them. What is wrong?',
    options: ['The open mics pick it up again, delayed', 'Nothing: the guest can follow the show', 'The program is too quiet for the guest to hear'],
    correct: 'The open mics pick it up again, delayed',
    explain: 'A loudspeaker near an open mic sends the program back into it, and the guest hears a delayed copy. Cues and the program return (the program sent back to the reporter) go to the reporter’s earpiece.',
    why: {
      'Nothing: the guest can follow the show': 'The program would loop into the open mics, delayed.',
      'The program is too quiet for the guest to hear': 'Turning it up makes the loop worse.',
    },
  },
  {
    id: 'b10.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · The answer begins before the mic arrives. What is lost?',
    options: ['The first words, heard from too far away', 'The last words, cut off by the next question', 'Nothing: the gain makes up the difference'],
    correct: 'The first words, heard from too far away',
    explain: 'Until the mic reaches the mouth, the answer sounds distant. Move first, pause, then let the guest answer.',
    why: {
      'The last words, cut off by the next question': 'The late move costs the beginning of the answer, not the end.',
      'Nothing: the gain makes up the difference': 'Gain raises the crowd with the distant words.',
    },
  },
  {
    id: 'b10.mic.1',
    page: 'microphone',
    prompt: 'The reporter cannot always aim precisely as the guest turns. Which handheld is more forgiving?',
    options: ['An omni: small aiming errors matter less', 'A supercardioid: it hears only the mouth', 'A shotgun: it reaches the mouth from farther'],
    correct: 'An omni: small aiming errors matter less',
    explain: 'An omni hears much the same in every direction, so a voice a little off its front does not sound much duller. It also hears the crowd from every side — keep it close.',
    why: {
      'A supercardioid: it hears only the mouth': 'A supercardioid needs MORE accurate aim, and it hears more than the mouth.',
      'A shotgun: it reaches the mouth from farther': 'A shotgun does not reach farther; distance still decides.',
    },
  },
  {
    id: 'b10.mic.2',
    page: 'microphone',
    prompt: 'You switch to a supercardioid handheld in heavy crowd noise. What do you check?',
    options: ['Where the PA sits against its rear lobe', 'That it is held a long way from the mouth', 'Nothing: a tighter pattern isolates the voice'],
    correct: 'Where the PA sits against its rear lobe',
    explain: 'A supercardioid hears less from the sides but has a small lobe behind; it hears least from the back left and the back right. Aim it carefully at the mouth and check the PA.',
    why: {
      'That it is held a long way from the mouth': 'Moving it away is not the fix: keep it close.',
      'Nothing: a tighter pattern isolates the voice': 'No pattern isolates a voice in a stadium.',
    },
  },
  {
    id: 'b10.mic.3',
    page: 'microphone',
    prompt: 'A handheld is held far from the mouth. What can a narrow pattern do about it?',
    options: ['Little: distance matters far more', 'Reach the voice from farther, like a telescope', 'Make up for it once the gain is turned up to match'],
    correct: 'Little: distance matters far more',
    explain: 'A pattern trims some directions; it cannot pull a distant voice ahead of a crowd. Getting close to the speaking mouth comes first.',
    why: {
      'Reach the voice from farther, like a telescope': 'A pattern does not reach; it only hears less from some directions.',
      'Make up for it once the gain is turned up to match': 'Gain raises the crowd by the same amount.',
    },
  },
  {
    id: 'b10.mic.4',
    page: 'microphone',
    prompt: 'The reporter wears a headset boom. What still needs a mic?',
    options: ['The guest: the headset hears the reporter', 'Nothing: the headset hears both of them clearly', 'The crowd: the headset cancels it'],
    correct: 'The guest: the headset hears the reporter',
    explain: 'A headset keeps its mic at one steady distance from the reporter’s mouth; the guest still needs a handheld, a body mic or a boom.',
    why: {
      'Nothing: the headset hears both of them clearly': 'The headset mic sits at the corner of the reporter’s mouth, so the guest sounds distant, with a lot of crowd noise.',
      'The crowd: the headset cancels it': 'The crowd has its own mics; even a noise-canceling headset only lowers it.',
    },
  },
  {
    id: 'b10.place.1',
    page: 'placement',
    prompt: 'A starting point says “under 15 cm”. What is it measured from?',
    options: ['The speaker’s lips, to the front of the mic', 'The reporter’s hand, to the guest’s chin', 'The camera’s lens, to the mic’s flag'],
    correct: 'The speaker’s lips, to the front of the mic',
    explain: 'The voice leaves at the mouth, so the distance starts at the speaking person’s lips and ends at the mic’s grille.',
    why: {
      'The reporter’s hand, to the guest’s chin': 'The voice does not leave from either of those points. Measure from the lips.',
      'The camera’s lens, to the mic’s flag': 'The camera decides what shows, not the distance that matters.',
    },
  },
  {
    id: 'b10.place.2',
    page: 'placement',
    prompt: 'A gusty wind rumbles in the handheld. What would you try first?',
    options: ['A wind cover for the conditions; turn out of the wind', 'A deep low cut on the channel, and nothing else', 'Press the foam windscreen against the mouth'],
    correct: 'A wind cover for the conditions; turn out of the wind',
    explain: 'Use wind protection fit for the conditions, and have both people turn or move to a sheltered, permitted spot. A filter cannot repair wind overload; a foam screen is not waterproof.',
    why: {
      'A deep low cut on the channel, and nothing else': 'A filter cannot repair an input the wind has already overloaded.',
      'Press the foam windscreen against the mouth': 'Pressed to the mouth, it adds breath and handling noise, and it is not hygienic.',
    },
  },
  {
    id: 'b10.place.3',
    page: 'placement',
    prompt: 'The guest wears an approved body mic and also answers into the handheld, both open. What can happen?',
    options: ['Some frequencies of the voice cancel', 'The voice gets twice as clear', 'The body mic switches off by itself'],
    correct: 'Some frequencies of the voice cancel',
    explain: 'One voice reaches the two mics at slightly different times, so some frequencies cancel when the mics are mixed together. Choose one, or make a deliberate transition between them.',
    why: {
      'The voice gets twice as clear': 'Two copies at different delays sound hollower, not clearer.',
      'The body mic switches off by itself': 'Nothing switches by itself: choose the mic on purpose.',
    },
  },
  {
    id: 'b10.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Where does almost all of the guest’s voice leave?',
    options: ['The mouth — distances start at the lips', 'The throat, low in the neck where the vocal folds are', 'The chest, behind the breastbone, where it resonates'],
    correct: 'The mouth — distances start at the lips',
    explain: 'The voice is made in the throat but leaves through the mouth (on m, n and ng through the nose instead). Distances are read from the lips.',
    why: {
      'The throat, low in the neck where the vocal folds are': 'The vocal folds start the sound; it leaves through the mouth.',
      'The chest, behind the breastbone, where it resonates': 'The chest is not where the voice leaves.',
    },
  },
  {
    id: 'b10.ctx.1',
    page: 'context',
    prompt: 'The sideline is loud, and the PA is high beyond the camera. What is a fair first step for the handheld?',
    options: ['Close to the speaking mouth, rejection to the PA', 'Farther from the mouth, for a cleaner-sounding answer', 'Turned up until the voice is louder than the PA'],
    correct: 'Close to the speaking mouth, rejection to the PA',
    explain: 'A close mic hears the voice louder than the crowd and the PA; then turn the pattern’s rejection toward the PA as far as you can while the mic still faces the mouth.',
    why: {
      'Farther from the mouth, for a cleaner-sounding answer': 'Moving farther away makes the crowd and the PA louder compared with the voice.',
      'Turned up until the voice is louder than the PA': 'Gain raises the PA with the voice.',
    },
  },
  superNull('b10.ctx.2', 'context', 'PA'),
  {
    id: 'b10.ctx.studio',
    page: 'context',
    prompt: 'A scheduled post-event guest stands in front of a backdrop, and you have time to prepare. What is a fair first setup?',
    options: ['An approved body mic, or a boom outside the frame', 'A handheld left on a stand right beside the backdrop', 'A camera-top mic, since the camera is close by'],
    correct: 'An approved body mic, or a boom outside the frame',
    explain: 'With time and approval, a body mic or a boom at a controlled mark gives a steady, repeatable voice — each on its own channel.',
    why: {
      'A handheld left on a stand right beside the backdrop': 'A mic on a stand is not at the mouth, and the guest will move.',
      'A camera-top mic, since the camera is close by': 'The camera is meters away, so the voice sounds distant, with a lot of crowd noise.',
    },
  },
  {
    id: 'b10.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Before anything is attached to a guest’s uniform, what is needed?',
    options: ['Their approval and the event’s', 'A quick check that it fits them well', 'The camera operator’s say-so'],
    correct: 'Their approval and the event’s',
    explain: 'Get approval first, from the guest and from the event, and never attach anything to regulated or protective gear.',
    why: {
      'A quick check that it fits them well': 'Fit comes after approval.',
      'The camera operator’s say-so': 'The camera operator cannot approve a mount on a person.',
    },
  },
  {
    id: 'b10.two.1',
    page: 'twoMic',
    prompt: 'With two handhelds open, the reporter’s voice sounds hollow. Why?',
    options: ['It reaches the guest’s mic later', 'The guest’s mic reverses its polarity', 'The closer mic is louder, so it cancels'],
    correct: 'It reaches the guest’s mic later',
    explain: 'The reporter’s voice reaches their own mic first and the guest’s later. When the two mics are mixed together, some frequencies arrive out of step and cancel. This is called comb filtering.',
    why: {
      'The guest’s mic reverses its polarity': 'Distance delays a sound; it does not flip its polarity.',
      'The closer mic is louder, so it cancels': 'A level difference changes how deep the notches are; the delay makes them.',
    },
  },
  polarityDelay('b10.two.2'),
  {
    id: 'b10.two.3',
    page: 'twoMic',
    prompt: 'The guest lowers their mic to the waist in the excitement. What happens?',
    options: ['Their voice gets quieter compared with the crowd', 'Nothing much, since the mic is still in their own hand', 'The voice gets clearer away from the breath'],
    correct: 'Their voice gets quieter compared with the crowd',
    explain: 'At the waist the mic is far from the mouth: the guest gets quieter compared with the crowd and the reporter’s voice. Ask the guest to hold the mic steady at mouth level, or use the handoff.',
    why: {
      'Nothing much, since the mic is still in their own hand': 'In the hand, but far from the mouth — the distance counts.',
      'The voice gets clearer away from the breath': 'Away from the breath, yes — and away from the voice too.',
    },
  },
  {
    id: 'b10.two.4',
    page: 'twoMic',
    prompt: 'Why keep the reporter and the guest on separate labeled channels?',
    options: ['Each can be checked and balanced alone', 'Two channels make both of the voices louder', 'So the two mics form a stereo pair'],
    correct: 'Each can be checked and balanced alone',
    explain: 'On separate channels each voice can be soloed, leveled, pulled down when unused and checked in mono. If you put both voices onto one channel, you cannot separate them later.',
    why: {
      'Two channels make both of the voices louder': 'Level comes from gain, not from channels.',
      'So the two mics form a stereo pair': 'They are two close voice mics, not a stereo pair.',
    },
  },
  {
    id: 'b10.prac.gain',
    page: 'practice',
    prompt: 'A close cheer behind the guest turns on the overload light; the answers stay well below overload. What do you do?',
    options: ['Lower the input gain; leave headroom for peaks', 'Pull the channel fader down until the cheer is clean', 'Ask the crowd to cheer more quietly'],
    correct: 'Lower the input gain; leave headroom for peaks',
    explain: 'Set gain with headroom for a shout or a close cheer, at every stage. A lower fader does not undo clipping at the input.',
    why: {
      'Pull the channel fader down until the cheer is clean': 'The overload is at the input, before the fader.',
      'Ask the crowd to cheer more quietly': 'The crowd is part of the event, so set the gain for it.',
    },
  },
  {
    id: 'b10.prac.3',
    page: 'practice',
    prompt: 'What would justify a second handheld at a sideline interview?',
    options: ['A handoff that cannot work, with a channel for each mic', 'More mics make the interview sound bigger', 'The guest’s voice needs more level than one mic gives'],
    correct: 'A handoff that cannot work, with a channel for each mic',
    explain: 'Separate handhelds make sense when a handoff is impractical and both people know how to use a mic. Put each mic on its own channel, and turn the unused one down.',
    why: {
      'More mics make the interview sound bigger': 'More open mics mean more crowd noise and more comb filtering.',
      'The guest’s voice needs more level than one mic gives': 'Level comes from distance and gain, not from another mic.',
    },
  },
  {
    id: 'b10.mix.1',
    page: 'practice',
    prompt: 'Someone suggests a long shotgun from the stands instead of a handheld. What is a fair answer?',
    options: ['It will not isolate a distant voice in a stadium', 'It will, since a shotgun reaches much farther than a handheld', 'It will, if the crowd stays quiet enough'],
    correct: 'It will not isolate a distant voice in a stadium',
    explain: 'A shotgun’s narrow pickup does not turn a distant sideline into an isolated voice: distance still decides.',
    why: {
      'It will, since a shotgun reaches much farther than a handheld': 'A shotgun does not reach farther; its pickup narrows only at higher frequencies.',
      'It will, if the crowd stays quiet enough': 'The crowd is part of the event, so plan for it.',
    },
  },
  {
    id: 'b10.mix.2',
    page: 'practice',
    prompt: 'The radio mic drops out at one interview mark. Who chooses a new frequency?',
    options: ['The event’s radio coordinator', 'You, on the receiver right away', 'The guest’s team, on the day'],
    correct: 'The event’s radio coordinator',
    explain: 'The radio coordinator owns the frequencies. Walk the marks and the route, listen for dropouts, and use the cabled fallback until the problem is fixed.',
    why: {
      'You, on the receiver right away': 'If you change a frequency on your own, it can interfere with other systems.',
      'The guest’s team, on the day': 'Frequencies are coordinated for the whole venue.',
    },
  },
  removeDelayVoice('b10.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'b10.sym.first',
    observation: 'The first words of each answer sound distant',
    firstChecks: 'Where is the mic when the answer starts? Is it left between the mouths, or lowered after the question?',
    options: ['Move the mic first, then pause for the answer', 'Raise the gain on the first words of each answer', 'Ask the guest to start their answers more loudly'],
    correct: 'Move the mic first, then pause for the answer',
    explain: 'Question, move, pause, answer: the mic is at the guest’s mouth before the first word.',
    why: {
      'Raise the gain on the first words of each answer': 'Gain raises the crowd with the distant words.',
      'Ask the guest to start their answers more loudly': 'How loudly the guest answers is up to them; fix the timing of the move.',
    },
  },
  {
    id: 'b10.sym.wind',
    observation: 'Wind rumble and overload in gusts',
    firstChecks: 'Is the wind cover right for the conditions? Can the bodies turn, or the interview move to shelter inside the approved area?',
    options: ['A proper wind cover; turn or move out of the wind', 'Add a deep low cut on the channel and carry on', 'Cup the grille with the hand to shield it from the wind'],
    correct: 'A proper wind cover; turn or move out of the wind',
    explain: 'Protect the mic from the wind, and turn so that the wind hits it from another angle. A filter cannot repair wind overload; a cupped grille changes the pattern.',
    why: {
      'Add a deep low cut on the channel and carry on': 'A filter after the overload cannot undo it.',
      'Cup the grille with the hand to shield it from the wind': 'Cupping changes the mic’s pattern and adds handling noise.',
    },
  },
  {
    id: 'b10.sym.crowd',
    observation: 'The crowd swamps the answers',
    firstChecks: 'How far is the mic from the speaking mouth? Is it aimed at the mouth? Are unused mics open?',
    options: ['Bring the mic closer, aimed at the mouth', 'Turn the gain up until the voice is on top', 'Swap to a long shotgun held farther away'],
    correct: 'Bring the mic closer, aimed at the mouth',
    explain: 'Distance and aim decide how much voice the mic hears compared with the crowd; pull the unused mics down. A directional pattern helps only if it is aimed and close.',
    why: {
      'Turn the gain up until the voice is on top': 'Gain raises the crowd by the same amount.',
      'Swap to a long shotgun held farther away': 'Farther away is worse, and a shotgun does not reach farther.',
    },
  },
  {
    id: 'b10.sym.handling',
    observation: 'Thumps and rubbing on the handheld',
    firstChecks: 'Is the grip changing? Is the cable pulling? Is the flag knocking anything?',
    options: ['A steady grip, the cable slack, the flag clear', 'Cut the low end hard on the channel and carry on', 'Hand the mic over and let the guest hold it'],
    correct: 'A steady grip, the cable slack, the flag clear',
    explain: 'Handling noise starts at the hand. Keep a steady grip, leave slack in the cable, and make sure the flag touches nothing.',
    why: {
      'Cut the low end hard on the channel and carry on': 'A hard cut thins the voice and only softens the knocks. Fix the grip and the cable first.',
      'Hand the mic over and let the guest hold it': 'An untrained hand usually adds more handling noise, and the mic drops away from the mouth.',
    },
  },
  {
    id: 'b10.sym.dropout',
    observation: 'The radio mic drops out at one mark',
    firstChecks: 'Is the receiver in line of sight? Batteries? Is the frequency coordinated? Is the fallback ready?',
    options: ['Tell the radio coordinator; use the fallback', 'Change the frequency yourself on the spot', 'Turn the receiver’s output up until it comes back'],
    correct: 'Tell the radio coordinator; use the fallback',
    explain: 'The radio coordinator owns the frequencies and the antenna plan; switch to the tested cabled mic or another channel meanwhile.',
    why: {
      'Change the frequency yourself on the spot': 'An uncoordinated change can collide with other systems.',
      'Turn the receiver’s output up until it comes back': 'Level does not fix a lost radio signal.',
    },
  },
  hollowSymptom('b10.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'b10.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of an interview setup in the order you would do them.',
    steps: [
      { text: 'Confirm the approved zone, the camera, the feed and the exit', early: 'Start with where you may work, before any equipment.' },
      { text: 'Assign who moves the mic, who runs the camera, who monitors', early: 'Name the people before you rehearse.' },
      { text: 'Choose the mic and its wind cover for the conditions', early: 'Choose the mic once you know the place.' },
      { text: 'Rehearse the handoff: question, move, pause, answer', early: 'Rehearse once the mic is chosen.' },
      { text: 'Set gain with headroom for a shout or a cheer', early: 'Gain comes once the handoff works.' },
      { text: 'Check the speech in the real program, then the return and the cues', early: 'Check the program, the return and the cues once the level is set.' },
      { text: 'Test the radio path along the route; ready the fallback', early: 'The radio path and the fallback come last.' },
    ],
    explain: 'This is a sensible order. Never attach anything to a person without approval, and never let anyone step into play or block a route.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'b10.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A sudden sideline interview seconds after play: one reporter, one guest out of breath, a loud crowd, a gusty wind.',
    setups: [
      { id: 'a', label: 'One omni handheld with a wind cover, moved to each mouth', ok: true, power: 'none', feedback: 'A suggested start: it forgives small aiming errors. Move it before each answer and check the wind.' },
      { id: 'b', label: 'A cardioid handheld, kept close and aimed at each mouth', ok: true, power: 'none', feedback: 'A suggested start in heavy noise — if the reporter aims well and keeps it close.' },
      { id: 'c', label: 'One handheld held still halfway between the two', ok: false, power: 'none', feedback: 'Too far from both mouths: the answers sound distant, and the crowd is almost as loud.' },
      { id: 'd', label: 'A body mic clipped on the guest as they walk up', ok: false, power: 'pack', feedback: 'There is no time for approval or a proper fit — and nothing goes on a person without approval.' },
      { id: 'e', label: 'A long shotgun from behind the camera', ok: false, power: 'phantom', feedback: 'Distance still decides; it will not isolate the voice in a stadium.' },
    ],
    reasons: [docReason('the speaking person’s lips'), clearReason('the faces, the lens and the routes'), { id: 'r.handoff', label: 'The mic reaches each person before they speak', role: 'required', feedback: 'Say how the first words are caught.' }, { id: 'r.pattern', label: 'The pattern isolates the voice from the crowd', role: 'wrong', feedback: 'No pattern isolates a voice in a stadium.' }, BRAND_REASON('reporter'), LOUD_VOICE],
    explain: 'More than one setup passes. What counts is the reasoning: a mic close to the speaking mouth, moved before the answer, clear of faces, the lens and the routes — and no promise that a pattern removes the crowd.',
  },
  {
    id: 'b10.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A scheduled post-event guest at a mark in front of a backdrop; time to prepare; the guest agrees to be fitted.',
    setups: [
      { id: 'a', label: 'An approved body mic at the breastbone, its own channel', ok: true, power: 'pack', feedback: 'A suggested start: steady, with nothing in the hands — check for rubbing clothes and sweat, and check the radio path.' },
      { id: 'b', label: 'A boom held outside the frame, aimed down at the mouth', ok: true, power: 'phantom', feedback: 'A suggested start: nothing on the body. Keep the boom close, and re-aim it as the guest moves.' },
      { id: 'c', label: 'The body mic and a handheld both open, to be safe', ok: false, power: 'none', feedback: 'Two open mics on one voice make it sound hollow (comb filtering). Choose one, or switch on purpose.' },
      { id: 'd', label: 'A mic on the camera, since the shot is close', ok: false, power: 'none', feedback: 'The camera is meters away, so the voice sounds distant, with a lot of crowd noise.' },
      { id: 'e', label: 'A mic taped to the guest’s protective gear', ok: false, power: 'none', feedback: 'Never improvise a mount on regulated or protective gear.' },
    ],
    reasons: [docReason('the lips'), clearReason('the faces, the frame and the walkway'), { id: 'r.approval', label: 'The guest and the event approved the fit', role: 'required', feedback: 'Say who approved putting a mic on the guest.' }, { id: 'r.radio', label: 'The radio channel is coordinated and a fallback is ready', role: 'optional', feedback: 'A fair post-event reason.' }, BRAND_REASON('post-event interview'), { id: 'r.both', label: 'Two open mics on the guest give a fuller voice', role: 'wrong', feedback: 'Two open mics on one voice sound hollower.' }],
    explain: 'Two setups pass. What counts is the reasoning: a steady mic close to the mouth, approved, on its own channel, with a fallback — and never two open mics on one voice by accident.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: where does the guest’s voice leave the body?', options: ['The chest', 'The mouth (and the nose)', 'The throat'], after: 'Now go EVENT by EVENT (or PLAY ONCE), then move the handheld between the two and open the mics.' },
  microphone: { prompt: 'Before you move anything: which handheld forgives small aiming errors?', options: ['An omni', 'A supercardioid', 'Neither of them'], after: 'Now choose each TYPE and see where it starts.' },
  placement: { prompt: 'Predict: you leave the handheld halfway between the two mouths. What changes?', options: ['More crowd, less voice', 'A closer voice', 'It depends on this guest'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The PA is high beyond the camera. Where does a supercardioid aimed at the guest reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the guest’s mic polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'sound',
    prompt: 'A handheld is left halfway between the reporter and the guest. What does the answer sound like?',
    options: ['Distant, with the crowd almost as loud', 'Clear, since both are within reach', 'Louder, since the mic is in the middle'],
    correct: 'Distant, with the crowd almost as loud',
    explain: 'Halfway is far from both mouths: the voice drops and gain raises the crowd with it.',
    why: {
      'Clear, since both are within reach': 'Being within reach is not the same as being at the mouth. The distance counts.',
      'Louder, since the mic is in the middle': 'A mic in the middle is farther from the guest’s mouth, so their voice is quieter, not louder.',
    },
  },
  {
    id: 'q.2',
    covers: 'sound',
    prompt: 'When should the handheld reach the guest?',
    options: ['Before the answer: move, pause, answer', 'After the guest’s first few words are out', 'Halfway through the answer, when it settles'],
    correct: 'Before the answer: move, pause, answer',
    explain: 'The mic arrives before the answer starts, so the first words are caught close to the mouth.',
    why: {
      'After the guest’s first few words are out': 'Those words would be distant.',
      'Halfway through the answer, when it settles': 'Half the answer would be distant.',
    },
  },
  {
    id: 'q.3',
    covers: 'setting',
    critical: true,
    prompt: 'A better angle means standing in an athletes’ route for a moment. What do you do?',
    options: ['Keep the route clear; work from where you are', 'Step in quickly while play is stopped for a moment', 'Ask event staff to hold the route open for you'],
    correct: 'Keep the route clear; work from where you are',
    explain: 'Never step into play or block a medical, official, athlete or security route for a better sound.',
    why: {
      'Step in quickly while play is stopped for a moment': 'A stoppage does not open a route to the crew.',
      'Ask event staff to hold the route open for you': 'The route is for the athletes and the medical staff, not the crew.',
    },
  },
  {
    id: 'q.4',
    covers: 'setting',
    prompt: 'Before a body mic goes on a guest, what is needed?',
    options: ['The guest’s and the event’s approval', 'A quick fit while the camera rolls', 'The reporter’s go-ahead, and nothing more'],
    correct: 'The guest’s and the event’s approval',
    explain: 'Get approval first, through the event’s process, and never attach anything to regulated or protective gear.',
    why: {
      'A quick fit while the camera rolls': 'Approval and a proper fit come before the shot.',
      'The reporter’s go-ahead, and nothing more': 'The guest and the event approve, not the crew alone.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'Where do the producer’s cues and the program return go?',
    options: ['The reporter’s earpiece only', 'A loudspeaker beside the interview', 'Into the program, so viewers hear them'],
    correct: 'The reporter’s earpiece only',
    explain: 'Cues and the return go to the reporter’s earpiece. A loudspeaker loops into the open mics; cues on air are a routing fault.',
    why: {
      'A loudspeaker beside the interview': 'The open mics would pick it up again, delayed.',
      'Into the program, so viewers hear them': 'Cues are for the reporter, kept off the air.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    prompt: 'Thunder is heard during an outdoor interview. What now?',
    options: ['Stop and get to a safe shelter at once', 'Finish the answer, then go inside', 'Wait in the dugout until the storm passes'],
    correct: 'Stop and get to a safe shelter at once',
    explain: 'Stop and get into a safe shelter — a substantial building or a hard-topped vehicle — and wait 30 minutes after the last thunder. Dugouts and open rain shelters are not safe.',
    why: {
      'Finish the answer, then go inside': 'Do not stay to finish: stop at once.',
      'Wait in the dugout until the storm passes': 'Dugouts and open rain shelters are not safe.',
    },
  },
];

const wedges: Wedge[] = [
  {
    id: 'pa',
    label: 'the PA high beyond the camera',
    short: 'PA',
    p: { x: PA_C.x, y: FLOOR, z: PA_C.z },
    lift: FLOOR - PA_C.y,
    faces: { x: -1, y: 0, z: 0 },
    note: 'High beyond the camera, to the guest’s front-right. It reaches the handheld from above, on the camera side. The pattern’s rejection can be aimed only so far while the mic still faces the mouth.',
    prov: { kind: 'illustrative', reason: 'a typical stadium sideline: the PA’s place and height are drawing defaults' },
    glyph: 'none',
  },
];

export const B10_LESSON: Lesson = {
  id: 'B10',
  labId: 'broadcast',
  title: 'Sideline and Post-Event Interviews',
  subtitle: 'One handheld moved to the mouth before the answer starts — a body mic or a boom when there is time, inside the approved area',
  noun: { one: 'interview', many: 'interviews', about: 'miking a sports interview', subject: 'guest', person: true },
  model: B10_MODEL,
  micTypeIds: ['bcFlagOmni', 'bcFlagCard', 'bcFlagSuper', 'bcHeadsetBoom', 'locLav', 'locBoomSgCap'],
  zones: B10_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A sports interview: a reporter and a guest — an athlete, a coach — seconds after play at the sideline, or at a post-event mark (the spot where the guest is asked to stand). Expect one or more people talking as they move, a loud crowd, a PA, wind, cameras and limited access.', src: 'LESSON' },
    { title: 'WHERE YOU MEET IT', text: 'Sidelines, mixed zones (where athletes pass the press) and post-event backdrops: a handheld with a flag in the reporter’s hand, a headset on a reporter who does this often, a body mic or a boom for a scheduled guest.', src: 'LESSON' },
    { title: 'WHAT IT DOES', text: 'It keeps the question and the answer intelligible on the program — the first words of the answer included — while everyone stays inside the approved area.', src: 'LESSON' },
    { title: 'NO SINGLE RIGHT DISTANCE', text: 'The capsule, the windscreen, the voice and the framing all change the right place. Begin close to the speaking mouth, move with the conversation, and adjust by listening. Experimentation is encouraged.', src: 'LESSON' },
  ],
  sound: {
    stages: [
      { title: 'Breath from the lungs', text: 'The lungs push air up the windpipe. After play the guest is often out of breath, so the air comes in short bursts.' },
      { title: 'The vocal folds buzz', text: 'In the voice box, low in the throat, two small folds come together and the breath sets them buzzing. That buzz is the raw sound of the voice.' },
      { title: 'The throat and mouth shape it', text: 'The throat, the tongue, the lips and the open mouth shape the buzz into vowels and words; the tongue, the teeth and the lips add the consonants.' },
      { title: 'It leaves the mouth', text: 'Almost all of it leaves through the open mouth, but m, n and ng leave through the nose. Every distance here is measured from the speaking person’s lips.' },
    ],
    attack: 'P and B push a puff of air straight out of the lips, and a breathless guest pushes harder. A handheld a little below the mouth, still aimed at it, keeps the capsule out of the worst of it.',
    body: 'The vowels carry most of the level and the tone. Close to a directional mic they gain low end (the proximity effect); farther away, more of the crowd, the wind and the other voice join in. These are tendencies, so check them by ear.',
    head: { diameterMm: 0, rods: 0, label: 'the mouth', strikeSrc: 'LESSON' },
  },
  setting: {
    items: [
      { id: 'guest', label: 'the guest', short: 'GUEST', note: 'The guest is standing, and every distance is measured from their lips. They are out of breath, and they turn to the reporter and the camera.', prov: { kind: 'illustrative', reason: 'the shared figure standing (drawing default)' }, tag: 'THE SOURCE', scene: 'all' },
      { id: 'reporter', label: 'the reporter', short: 'REPORTER', note: 'Beside the guest, holding the mic and moving it to whoever speaks — or with their own headset.', prov: { kind: 'illustrative', reason: 'the lesson L12, L21; the place a drawing default' }, tag: 'THE OTHER VOICE', scene: 'all' },
      { id: 'play', label: 'the play area and the routes', short: 'KEEP CLEAR', note: 'Nobody steps into play or blocks a medical, official, athlete or security route; the exit stays clear.', prov: { kind: 'illustrative', reason: 'the lesson L5, L35' }, tag: 'SAFETY', scene: 'stage' },
      { id: 'crowd', label: 'the crowd and the PA', short: 'CROWD · PA', note: 'Every open mic hears them: keep the mic close to the speaking mouth, and aim the pattern’s rejection at the PA.', prov: { kind: 'illustrative', reason: 'the lesson L3, L28' }, tag: 'NOISE', scene: 'all' },
      { id: 'wind', label: 'the wind', short: 'WIND', note: 'Use a wind cover that suits the conditions. Have both people turn, or move to a sheltered, permitted spot.', prov: { kind: 'illustrative', reason: 'the lesson L29' }, tag: 'WIND', scene: 'stage' },
      { id: 'camera', label: 'the camera', short: 'CAMERA', note: 'The mic and its flag stay close without hiding the face or hitting the lens; a nice shot is no reason for a distant mic.', prov: { kind: 'illustrative', reason: 'the lesson L6' }, tag: 'FRAME', scene: 'all' },
    ],
    stage: 'SIDELINE: one handheld close to the speaking mouth, moved before each answer, a wind cover on, inside the approved area with the exit clear.',
    studio: 'POST-EVENT: a body mic on a scheduled guest with approval, or a boom outside the frame — each on its own channel, a fallback ready.',
  },
  diagnostic,
  practice: {
    task: 'Choose a setup for a sudden sideline interview and for a scheduled post-event guest, describe an alternative, and explain what would justify a second mic. In an approved area, with real people and their agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'approval', label: 'Approved zone, camera, exit — approved by whom', kind: 'text' },
      { id: 'people', label: 'Who moves the mic, who runs the camera, who monitors', kind: 'text' },
      { id: 'mic', label: 'Mic and pattern', kind: 'choice', choices: ['handheld, omni', 'handheld, cardioid', 'handheld, supercardioid', 'reporter headset + guest handheld', 'body mic (approved)', 'boom', 'other'] },
      { id: 'wind', label: 'Wind cover, radio channel, the fallback', kind: 'text' },
      { id: 'routes', label: 'The program, the return and the cues', kind: 'text' },
      { id: 'notes', label: 'First words, crowd, handling (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The standing guest and reporter: the lips 1550 mm above the ground, the reporter 0.65 m to the guest’s left, both facing the camera’s way (the research’s “about 60° apart” is said in words) — drawing defaults; the heads are the voice family’s.', dims: ['yFloor'] },
    { text: 'The handheld: under 15 cm and a little below the breath is frame V’s close handheld row as a suggested start (the lesson gives no distance); its size and the flag are drawing defaults. The arm holding it is the shared figure’s (upper arm 30 cm, forearm 29 cm).', dims: [] },
    { text: 'The camera (2.5 m out), the sideline (1.3 m behind), the exit route, the PA (high beyond the camera), the backdrop, the boom operator and the boom’s 0.5–1 m trial band — drawing defaults.', dims: [] },
    { text: 'The handoff’s timeline is a strip of phases, not a clock; the levels it implies are by distance alone from point mouths (a simplified picture).', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every voice, wind and stadium is different: move the mic, experiment, and trust your ears and the place. The lab is silent and draws a simplified picture: two people standing side by side, mic patterns and the two-mic comb filter as textbook shapes, levels by distance alone. Distances are measured from the lips to the mic’s front. On a shotgun, they are measured to the capsule, about 20 cm behind the tip. Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps. From 3 m up, the value in parentheses is in feet, not inches. Never step into play or block a route, and always get approval before anything goes on a person.',
  copy: B10_COPY,
};
