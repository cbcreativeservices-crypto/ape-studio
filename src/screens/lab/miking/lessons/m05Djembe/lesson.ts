/**
 * M05 DJEMBE — the lesson's pages as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Djembe-Miking-Technique-Research.txt, "L<n>"
 * in COMMENTS only) with the fixes logged in CORRECTIONS_LOG.md (DJ-…).
 * The two published examples (a close top mic and a low mic; a farther top
 * mic and a mic underneath) are taught as different case examples, never as
 * rules (the lesson's own framing), in the starting-points voice.
 * The practice page is the shared PPractice: its ids (k.prac.*, k.mix.*) are
 * that page's contract.
 */
import type { DiagnosticItem, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import { OPPOSITE_SIDES_POLARITY, micRatingCheck } from '../../engine/model/sharedItems.ts';
import { handCopy, type HandLesson } from '../shared/handdrums/family.ts';
import { DJ_MODEL, DJ_WORDS } from './geometry.ts';
import { DJEMBE, DJ_DIMS as D, DJ_ZONES, HEAD_Y } from './model.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the djembe',
    goal: 'Get to know the djembe — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A djembe is a single-headed goblet drum, tuned with ropes and open at the bottom. The head gives the slap and tone, and the open foot lets out much of the bass. Work with the drum as the player holds or supports it.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how bass, tone and slap become sound — the head, the air in the bowl, the open foot — and where each leaves the drum.',
    credit: { scenarios: ['dj.snd.1', 'dj.snd.2', 'dj.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'Slaps and tones start at the head, near its edge; the bass is struck near the center, and much of it resonates out of the open foot. A mic hears more of whichever part it is near and facing. Test one mic before adding another.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the djembe sits in a group, the player’s space (hands, knees, feet and a tilted drum), what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['dj.set.1', 'dj.set.2', 'dj.set.3'], note: 'Answer the three checks.' },
    takeaway: 'Hands, wrists, knees, feet and the drum’s own movement are the player’s space: no stand, cable or prop goes there, and nothing goes under a drum that is resting on the floor. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the djembe by its properties — pattern, power, size, mount and peak level — not by its brand.',
    credit: { scenarios: ['dj.mic.1', 'dj.mic.2', 'dj.mic.3', 'dj.mic.4', 'dj.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A suitable dynamic or condenser can work above or below the drum. Pattern, response, peak level, size and mounting matter more than whether the mic is a dynamic or a condenser. A mic’s maximum SPL is not a hearing limit.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin: one mic above the head, and a low mic only when the opening is clear. Keep every mic clear of the hands, knees and feet. Then move the mic and see what changes.',
    credit: { scenarios: ['dj.place.1', 'dj.place.2', 'dj.place.3', 'dj.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'One starting point sits very close to the head, and another sits quite far above it. They are different cases, not rules. If one mic carries enough bass, a second is unnecessary. Use a low mic only where the opening is clear.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so the direction it rejects most faces the floor wedge — and know what a pattern cannot do.',
    credit: { scenarios: ['dj.ctx.1', 'dj.ctx.2', 'dj.ctx.studio', 'dj.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: tilt the mic (or change its pattern) until the floor wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Aim each mic’s pickup and rejection by its actual pattern: a cardioid rejects most straight behind, where supercardioids and hypercardioids have a small rear lobe. A bottom mic near a floor wedge hears the monitor too. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'With a top mic and a low or under mic, see how the arrival-time difference places comb-filter notches — and what polarity does and does not change.',
    credit: { scenarios: ['dj.two.1', 'dj.two.2', 'dj.two.3', 'dj.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The top and low mics hear different parts of the sound at different times — and their signals start in opposite directions, so flipping the polarity of one mic is a common first thing to try, never a rule. Flipping polarity turns the signal upside down; it does not remove a delay. Compare both states in mono.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the one-mic position, the opening, the player’s movement, the gain and the mono blend before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say what would justify adding a low mic.',
    credit: { scenarios: ['k.prac.order', 'k.prac.gain', 'k.prac.setup1', 'k.prac.setup2', 'k.prac.3', 'k.mix.1', 'k.mix.2', 'k.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real drum.' },
    takeaway: 'To pass, place one mic safely first, capture the bass, the tone and the slap, add a lower mic only when it is feasible, and check any pair in mono. More than one setup can pass.',
  },
};

/* Lesson refs (comments only): dj.set.* L5-L6, L24-L26 · dj.snd.* L5-L6, WP-DJEMBE ·
 * dj.mic.* L16, L25 · dj.place.* L10-L15 · dj.ctx.* L17-L23 · dj.two.* L27-L28 ·
 * practice L29-L42. */
const scenarios: MikingScenario[] = [
  {
    id: 'dj.set.1',
    page: 'setting',
    prompt: 'The player sits with the djembe between their knees and tilts it as they play. What must a mic stand stay clear of?',
    options: ['Hands, wrists, knees, feet — and the tilting drum itself', 'The front of the drum, so the audience can see the head', 'The rope tuning, so the drum stays in tune while playing'],
    correct: 'Hands, wrists, knees, feet — and the tilting drum itself',
    explain: 'Map the full space the hands, wrists, knees, legs and the drum move through; leave clearance for slaps and a tilted shell, and make sure no hardware can fall or pivot toward the player.',
    why: {
      'The front of the drum, so the audience can see the head': 'How it looks is not what matters for safety. The player’s body and the moving drum are.',
      'The rope tuning, so the drum stays in tune while playing': 'Clamp nothing to the ropes. The space to keep clear is where the player and the drum move.',
    },
  },
  micRatingCheck({ id: 'dj.set.2', page: 'setting', mic: 'djembe mic', loudest: 'the loudest slap' }),
  {
    id: 'dj.set.3',
    page: 'setting',
    prompt: 'The djembe rests flat on the floor. Can you put a mic under its opening?',
    options: ['No — on the floor the opening is closed; don’t tip it on a block for a mic', 'Yes — tip the drum onto a block or a book so a small mic fits underneath', 'Yes — a thin mic can slide under the foot’s edge'],
    correct: 'No — on the floor the opening is closed; don’t tip it on a block for a mic',
    explain: 'Do not place a mic under a drum resting on the floor, alter how the player supports it, or prop it precariously. If there is no safe, repeatable lower position, keep one well-placed top mic.',
    why: {
      'Yes — tip the drum onto a block or a book so a small mic fits underneath': 'Never prop the player’s drum precariously for a mic. Ask how they support it.',
      'Yes — a thin mic can slide under the foot’s edge': 'A mic there blocks the opening and sits under a drum that rests on the floor. Keep one good top mic instead.',
    },
  },
  {
    id: 'dj.snd.1',
    page: 'sound',
    prompt: 'Where on the head is a djembe’s bass stroke played?',
    options: ['With the palm and flat fingers, near the center', 'With the fingertips, right at the edge', 'With the side of the hand, on the rope ring at the top'],
    correct: 'With the palm and flat fingers, near the center',
    explain: 'The bass is struck with the palm and flat fingers near the center; tone and slap are struck closer to the edge.',
    why: {
      'With the fingertips, right at the edge': 'That is closer to how a slap is played. The bass is played near the center with the palm.',
      'With the side of the hand, on the rope ring at the top': 'The ring is not struck. The bass is played near the center of the head.',
    },
  },
  {
    id: 'dj.snd.2',
    page: 'sound',
    prompt: 'A tone and a slap are both struck close to the edge. What makes them different?',
    options: ['How much of the fingers and palm meets the head', 'How far from the center each one lands', 'How tight the ropes are pulled for each one'],
    correct: 'How much of the fingers and palm meets the head',
    explain: 'For a tone most of the fingers and the edge of the palm meet the skin; for a slap, only the edge of the palm and the fingertips. The simplified drawing of the head shows WHERE a stroke lands, not how the hand meets the skin.',
    why: {
      'How far from the center each one lands': 'Both land close to the edge; the contact area is what differs.',
      'How tight the ropes are pulled for each one': 'The tuning stays the same; the hand’s contact makes the difference.',
    },
  },
  {
    id: 'dj.snd.3',
    page: 'sound',
    prompt: 'What mostly sets the pitch of a djembe’s deep bass note?',
    options: ['The size and shape of the shell, not the skin’s tension', 'How tightly the ropes pull the goat skin over the top of the bowl', 'How hard the player strikes the head'],
    correct: 'The size and shape of the shell, not the skin’s tension',
    explain: 'The bass is the air in the bowl resonating through the waist and the open foot. Its pitch is set mostly by the shell’s size and shape, much less by the skin’s tension. Much of the bass leaves through the bottom.',
    why: {
      'How tightly the ropes pull the goat skin over the top of the bowl': 'Tension sets the head’s tones and slaps; the bass note is set by the shell.',
      'How hard the player strikes the head': 'Harder makes it louder, not lower or higher. The shell sets the bass pitch.',
    },
  },
  {
    id: 'dj.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A low mic aimed at the open foot tends to hear more of what?',
    options: ['The bass resonating out of the bottom of the drum', 'The slaps, struck near the edge of the head', 'Only the floor, since it sits so close to it'],
    correct: 'The bass resonating out of the bottom of the drum',
    explain: 'A lot of bass resonates out of the bottom of the drum. A low mic is an optional way to blend in more of that bass, often with less detail from the hands.',
    why: {
      'The slaps, struck near the edge of the head': 'Slaps start at the head, on top. The foot carries the bass.',
      'Only the floor, since it sits so close to it': 'It hears the drum’s bottom opening. It also hears floor reflections and noise from the player’s feet, so listen to what it picks up before you use it.',
    },
  },
  {
    id: 'dj.mic.1',
    page: 'microphone',
    prompt: 'The only spare input has no phantom power. Which of this page’s mic types can you still use?',
    options: ['The two compact dynamics: neither needs power', 'The slim condenser, since it is a small one', 'The slim condenser, if you keep it farther away'],
    correct: 'The two compact dynamics: neither needs power',
    explain: 'Dynamic mics need no power. The slim condenser needs phantom power. Check its power needs and the highest level it can take before choosing it.',
    why: {
      'The slim condenser, since it is a small one': 'Size does not decide power: the slim condenser still needs phantom power.',
      'The slim condenser, if you keep it farther away': 'Distance does not change what this condenser needs: it still needs phantom power.',
    },
  },
  {
    id: 'dj.mic.2',
    page: 'microphone',
    prompt: 'A mic maker suggests its compact low-frequency dynamic mic for djembe. What does that tell you about where to put the mic?',
    options: ['Nothing about position — it lists a use, not a location', 'Under the drum, since it is a bass mic', 'Inside the bowl, through the foot, as close to the bass as it can get'],
    correct: 'Nothing about position — it lists a use, not a location',
    explain: 'A product page that lists djembe as a use does not tell you where to put the mic. Choose the spot to suit the part being played, the drum’s opening and the player’s space.',
    why: {
      'Under the drum, since it is a bass mic': 'The listing names a use; whether a low position is safe and useful depends on the drum and its support.',
      'Inside the bowl, through the foot, as close to the bass as it can get': 'Nothing goes into the drum or blocks its opening.',
    },
  },
  {
    id: 'dj.mic.3',
    page: 'microphone',
    prompt: 'One report found a top mic “slap-heavy”; another found plenty of bass from a top mic. What do you conclude?',
    options: ['Different setups — test the one top mic before adding a second', 'One report is wrong, so trust the more recent one', 'Top mics carry too little bass, so a low mic is needed as well'],
    correct: 'Different setups — test the one top mic before adding a second',
    explain: 'Mic model, location, drum, player, support and setting differ, so the two reports do not contradict each other. Test the single upper mic first.',
    why: {
      'One report is wrong, so trust the more recent one': 'They describe different setups, not one experiment. Test it on the drum in front of you.',
      'Top mics carry too little bass, so a low mic is needed as well': 'One comparison found a full bass from a top mic. Test before adding a channel.',
    },
  },
  {
    id: 'dj.mic.4',
    page: 'microphone',
    prompt: 'Does a condenser automatically overload on a djembe, or a dynamic automatically sound dull?',
    options: ['No — check the actual model’s peak level and response', 'Yes — condensers overload on a hand drum played this hard', 'Yes — a dynamic loses the slap’s detail on a djembe'],
    correct: 'No — check the actual model’s peak level and response',
    explain: 'Do not assume that every condenser overloads or that every dynamic is dull. Pattern, response, maximum SPL, size and mounting matter more than whether the mic is a dynamic or a condenser.',
    why: {
      'Yes — condensers overload on a hand drum played this hard': 'That depends on the model’s rated peak level and where it sits.',
      'Yes — a dynamic loses the slap’s detail on a djembe': 'A dynamic can serve above or below; judge the model and its position.',
    },
  },
  {
    id: 'dj.place.1',
    page: 'placement',
    prompt: 'Two starting points: a top mic 5–10 cm above the head, or one about 41 cm from its center. Which is right?',
    options: ['Both are only examples — try one, then the other, and listen', 'The closer one: the nearer mic is the more accurate of the two', 'The farther one: close mics sound thin'],
    correct: 'Both are only examples — try one, then the other, and listen',
    explain: 'These distances are examples that depend on the drum, its height and safe clearance — not rules. A nearer mic picks up more direct sound but can exaggerate the sound of the hands hitting the skin. A farther mic blends the strokes together with more of the room.',
    why: {
      'The closer one: the nearer mic is the more accurate of the two': 'A nearer mic can exaggerate the sound of the hands hitting the skin and favor some strokes over others. Test it.',
      'The farther one: close mics sound thin': 'Not every close mic sounds thin. Try both, one change at a time.',
    },
  },
  {
    id: 'dj.place.2',
    page: 'placement',
    prompt: 'The top mic gives plenty of slap but little bass. What do you check first?',
    options: ['The top mic’s aim and distance, and whether the opening is clear', 'Add a low mic right away, whatever the drum is standing on or held by', 'Boost the lows until the bass returns'],
    correct: 'The top mic’s aim and distance, and whether the opening is clear',
    explain: 'Safely re-aim the top mic or move it farther away. If you still need more bass and the opening is clear, try a low mic and check the blend in mono.',
    why: {
      'Add a low mic right away, whatever the drum is standing on or held by': 'Only where the opening and the support allow it — and after the top mic has been tried.',
      'Boost the lows until the bass returns': 'Move the mic before processing: position decides what it hears.',
    },
  },
  {
    id: 'dj.place.3',
    page: 'placement',
    prompt: 'The player tilts the drum as they play. What happens to a low mic on a fixed stand?',
    options: ['Its view of the opening changes as the drum moves', 'Nothing — the opening stays in the same place', 'It hears more bass the more the drum tilts'],
    correct: 'Its view of the opening changes as the drum moves',
    explain: 'The player may change the drum’s tilt or height while playing, so the opening moves closer to or farther from a mic on a fixed stand. Move the mic to a spot that works for the whole performance, or use one top mic.',
    why: {
      'Nothing — the opening stays in the same place': 'A tilting drum moves its opening relative to a fixed mic.',
      'It hears more bass the more the drum tilts': 'There is no fixed rule: as the drum tilts, the distance and angle to the opening change, and so does the sound.',
    },
  },
  {
    id: 'dj.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · A low mic stand goes beside a raised djembe. What must its base and cable stay clear of?',
    options: ['The player’s feet and the drum’s support', 'The rope ring, so the drum stays in tune', 'The front of the drum, so it can be seen'],
    correct: 'The player’s feet and the drum’s support',
    explain: 'Keep the lower mic and cable out of foot traffic and from under an unstable instrument; confirm the stand’s stability.',
    why: {
      'The rope ring, so the drum stays in tune': 'Clamp nothing to the ropes. The base and cable must stay clear of the player’s feet and the drum’s support.',
      'The front of the drum, so it can be seen': 'How it looks is not what matters for safety.',
    },
  },
  {
    id: 'dj.ctx.1',
    page: 'context',
    prompt: 'On a loud stage, should you add a low mic for more bass?',
    options: ['Only if the top mic cannot capture it and the feedback margin allows it', 'Yes — on a loud stage a second mic helps the djembe cut through the band', 'Yes, and turn its low frequencies up in the wedge'],
    correct: 'Only if the top mic cannot capture it and the feedback margin allows it',
    explain: 'More open mics and low-frequency gain can lower the level you can reach before feedback. Work with the operator on a stable top mic; add a low mic if the bass cannot be captured otherwise and the margin permits.',
    why: {
      'Yes — on a loud stage a second mic helps the djembe cut through the band': 'Each open mic adds spill and feedback risk. Add it only for a real need.',
      'Yes, and turn its low frequencies up in the wedge': 'More low-frequency level in the monitor brings you closer to feedback.',
    },
  },
  {
    id: 'dj.ctx.2',
    page: 'context',
    prompt: 'A bottom mic sits near a floor wedge. What else does it hear?',
    options: ['The monitor, as well as the drum’s opening', 'Only the drum — the shell shields it', 'Nothing more, if it is a supercardioid'],
    correct: 'The monitor, as well as the drum’s opening',
    explain: 'A bottom mic near a floor wedge can hear the monitor as well as the drum. Aim its pickup and rejection with its actual pattern in mind.',
    why: {
      'Only the drum — the shell shields it': 'A low mic beside the drum is open to the stage; the shell does not shield it from a wedge.',
      'Nothing more, if it is a supercardioid': 'A supercardioid has a rear lobe; its rejection depends on where the wedge sits.',
    },
  },
  {
    id: 'dj.ctx.studio',
    page: 'context',
    prompt: 'You are recording a solo performance in a studio with a good room. What could justify a farther top mic?',
    options: ['More of the whole drum and the room, when the room is worth it', 'A farther mic makes the djembe sound louder and fuller in the recording', 'Distance removes the room from the sound'],
    correct: 'More of the whole drum and the room, when the room is worth it',
    explain: 'A stable position farther from the head includes more of the entire drum and the room. The room, and any other sound in it, becomes part of the pickup.',
    why: {
      'A farther mic makes the djembe sound louder and fuller in the recording': 'Farther means less direct sound; distance is for balance, not level.',
      'Distance removes the room from the sound': 'The reverse: the farther the mic, the more room it hears.',
    },
  },
  {
    id: 'dj.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where are the djembe’s tones and slaps struck?',
    options: ['Closer to the edge of the head', 'Right at the center of the head', 'On the shell below the rope ring'],
    correct: 'Closer to the edge of the head',
    explain: 'Tone and slap are struck closer to the edge; the bass near the center.',
    why: {
      'Right at the center of the head': 'That is where the bass is played.',
      'On the shell below the rope ring': 'The shell is not struck; tones and slaps are played on the head.',
    },
  },
  {
    id: 'dj.two.1',
    page: 'twoMic',
    prompt: 'You flip the polarity of mic B. What happens to the arrival-time difference?',
    options: ['Nothing: polarity flips the sign; the delay stays the same', 'It drops to zero, so the two arrivals now line up perfectly', 'The delay is cut in half: the flipped copy cancels half of it'],
    correct: 'Nothing: polarity flips the sign; the delay stays the same',
    explain: 'Flipping the polarity turns the signal upside down. It does not remove the difference in arrival time or line up all frequencies.',
    why: {
      'It drops to zero, so the two arrivals now line up perfectly': 'Flipping polarity changes the sign, not when the sound arrives.',
      'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic changes when the sound arrives.',
    },
  },
  {
    id: 'dj.two.2',
    page: 'twoMic',
    prompt: 'The low mic hears a stroke 1 ms after the top mic. The two copies reach the mixer with the same polarity and at equal level. Where is the first notch (ideal case)?',
    options: ['500 Hz, then 1.5 kHz, 2.5 kHz …', '1 kHz, then 2 kHz, 3 kHz, 4 kHz …', '250 Hz, then 750 Hz, 1.25 kHz …'],
    correct: '500 Hz, then 1.5 kHz, 2.5 kHz …',
    explain: 'The first cancellation is where the delay is half a period: f = 1 ÷ (2 × 0.001 s) = 500 Hz, then odd multiples. Inverted, the notches sit at 0, 1 kHz, 2 kHz … instead.',
    why: {
      '1 kHz, then 2 kHz, 3 kHz, 4 kHz …': 'That is the INVERTED set (whole multiples of 1 ÷ Δt). Same polarity cancels where the delay is half a period: 500 Hz.',
      '250 Hz, then 750 Hz, 1.25 kHz …': 'That needs a 2 ms delay. With 1 ms the first notch is at 1 ÷ (2 × 0.001 s) = 500 Hz.',
    },
  },
  {
    id: 'dj.two.3',
    page: 'twoMic',
    prompt: 'You have a top mic over the head and a low mic at the open foot. Is flipping the low mic’s polarity a sensible first thing to try?',
    options: ['Yes — the two start opposite; then compare both states by ear', 'No — a mic below a drum stays at normal polarity', 'Yes — and once flipped, it needs no further checking'],
    correct: 'Yes — the two start opposite; then compare both states by ear',
    explain: `As the head moves down, the air above it thins while air is pushed out of the foot. ${OPPOSITE_SIDES_POLARITY} Compare across bass, tones and slaps.`,
    why: {
      'No — a mic below a drum stays at normal polarity': 'The head and the foot push the air opposite ways at the same instant, so the pair usually starts opposite. No rule decides the setting — check both states.',
      'Yes — and once flipped, it needs no further checking': 'Flipping is where to start, not a rule: the delay between the mics can make either state the better one. Compare both by ear.',
    },
  },
  {
    id: 'dj.two.4',
    page: 'twoMic',
    prompt: 'With the low mic added, the bass vanishes when the two combine. What do you check first?',
    options: ['Whether each channel alone has body; then position and polarity', 'Turn the low mic up until the bass comes back', 'Invert the top mic, since the top one is usually the one that is wrong'],
    correct: 'Whether each channel alone has body; then position and polarity',
    explain: 'Move or re-aim a mic, then compare both polarity settings in mono at the levels you will use. You do not have to flip either mic’s polarity.',
    why: {
      'Turn the low mic up until the bass comes back': 'More level does not fix a cancellation.',
      'Invert the top mic, since the top one is usually the one that is wrong': 'Neither mic is “usually wrong”. Compare both states at matched level.',
    },
  },
  {
    id: 'k.prac.gain',
    page: 'practice',
    prompt: 'Typical strokes sit well below the overload light, but the strongest bass and slaps light it. What do you do?',
    options: ['Lower the input gain, or use a pad the manual allows, and re-check', 'Pull the channel fader well down until the loudest slaps sound clean', 'Ask the player to play the slaps softer during the show'],
    correct: 'Lower the input gain, or use a pad the manual allows, and re-check',
    explain: 'Set gain and any pad using the strongest expected bass and slap, checking both the mic and the input stages. A pad after an overloaded mic cannot remove the distortion.',
    why: {
      'Pull the channel fader well down until the loudest slaps sound clean': 'The overload happens at the input, before the fader. A lower fader only makes the clipped sound quieter.',
      'Ask the player to play the slaps softer during the show': 'Set gain for the strongest strokes the player intends to play.',
    },
  },
  {
    id: 'k.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a low mic to a good top mic on a djembe?',
    options: ['Bass the top mic misses, a clear opening, and a blend that works in mono', 'An extra channel gives the mix engineer far more options to work with later', 'The djembe needs more level than one mic can give'],
    correct: 'Bass the top mic misses, a clear opening, and a blend that works in mono',
    explain: 'Add a lower mic only when the extra control is worth using another channel, the opening and support allow it, and the blend holds up in mono.',
    why: {
      'An extra channel gives the mix engineer far more options to work with later': 'A second mic adds overlap, spill and feedback risk, so add one only for a clear reason.',
      'The djembe needs more level than one mic can give': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'k.mix.1',
    page: 'practice',
    prompt: 'A starting point says “2–4 in above the head at a 40–60° angle”. What else do you need to know?',
    options: ['What the angle is measured from, and whether the hands stay clear', 'The brand of the djembe, so the angle fits it', 'Nothing more — that wording already places the mic exactly where it goes'],
    correct: 'What the angle is measured from, and whether the hands stay clear',
    explain: 'That wording does not say what the angle is measured from (this lab measures it from straight down). Clearance from every slap comes first.',
    why: {
      'The brand of the djembe, so the angle fits it': 'The brand does not set the placement. What matters is where the angle is measured from and whether the hands stay clear.',
      'Nothing more — that wording already places the mic exactly where it goes': 'The angle needs a reference, and clearance is a separate check.',
    },
  },
  {
    id: 'k.mix.2',
    page: 'practice',
    prompt: 'Your floor wedge sits about 110° off a hypercardioid’s front axis. What can you expect?',
    options: ['Strong rejection on paper; less in reality, often least in the lows', 'Silence from the wedge, because it sits in the null', 'More pickup than from straight behind, where it rejects the most'],
    correct: 'Strong rejection on paper; less in reality, often least in the lows',
    explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and often least at low frequencies, which is where the djembe’s bass is.',
    why: {
      'Silence from the wedge, because it sits in the null': 'A null is infinitely deep only on paper. Real mics reject far less, and often least in the lows.',
      'More pickup than from straight behind, where it rejects the most': 'Straight behind, a hypercardioid has a rear lobe; its deepest rejection is off the rear axis.',
    },
  },
  {
    id: 'k.mix.3',
    page: 'practice',
    prompt: 'The top and low mics sound thin together. Which change reduces the arrival-time difference itself?',
    options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the mics', 'Turning the later mic up until it matches the earlier one'],
    correct: 'Moving a mic so the two paths are closer to equal',
    explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth; neither removes the delay.',
    why: {
      'Flipping the polarity switch on one of the mics': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
      'Turning the later mic up until it matches the earlier one': 'Level changes the depth of the notches, not where they are or the delay behind them.',
    },
  },
];

/* The lesson's troubleshooting table (L34-L40). */
const symptoms: Symptom[] = [
  {
    id: 's.nobass',
    observation: 'Plenty of slap, weak bass',
    firstChecks: 'Does the one upper position represent the bass in the room? Is the opening unobstructed?',
    options: ['The top mic’s position, and whether the opening is clear', 'Boost the lows with EQ until the bass sounds heavy enough', 'Ask the player to play more bass strokes'],
    correct: 'The top mic’s position, and whether the opening is clear',
    explain: 'Safely re-aim the top mic or move it farther away. If you still need more bass and the opening is clear, try a low mic and check the blend in mono.',
    why: {
      'Boost the lows with EQ until the bass sounds heavy enough': 'Move the mic before processing.',
      'Ask the player to play more bass strokes': 'What to play is the player’s choice. Place the mic so that it picks up all of it.',
    },
  },
  {
    id: 's.toobass',
    observation: 'The bass drowns out the articulation',
    firstChecks: 'Is the lower channel excessive, or is the top aimed at one stroke?',
    options: ['The low channel’s level, and the top mic’s aim', 'Turn both channels up so the slaps come through', 'Cut the highs on the top mic'],
    correct: 'The low channel’s level, and the top mic’s aim',
    explain: 'Turn the low mic down or leave it out, re-aim the top mic, and listen to the whole phrase again.',
    why: {
      'Turn both channels up so the slaps come through': 'Level lifts everything together; the balance stays wrong.',
      'Cut the highs on the top mic': 'That would lose more articulation, not less.',
    },
  },
  {
    id: 's.vanish',
    observation: 'The bass vanishes when the two mics combine',
    firstChecks: 'Does each channel alone have body?',
    options: ['Each channel alone; then reposition and compare polarity', 'Invert the low mic for good, since it sits below the drum', 'Turn the low mic up until the bass returns to the mix'],
    correct: 'Each channel alone; then reposition and compare polarity',
    explain: 'Move or re-aim a mic, then compare both polarity settings in mono at the levels you will use. You do not have to flip either mic’s polarity.',
    why: {
      'Invert the low mic for good, since it sits below the drum': 'Flipping is a common first thing to try, never a rule: compare both states at matched level.',
      'Turn the low mic up until the bass returns to the mix': 'More level does not fix a cancellation.',
    },
  },
  {
    id: 's.moves',
    observation: 'The low mic changes sound as the player moves',
    firstChecks: 'Does the opening move relative to the fixed capsule or the floor?',
    options: ['Whether the opening moves while the mic stays fixed', 'Ask the player to keep the drum perfectly still', 'Tape the drum to its support so it cannot move'],
    correct: 'Whether the opening moves while the mic stays fixed',
    explain: 'Move the mic to a spot that works through the whole performance, or use one top mic. Talk with the player about how they hold the drum.',
    why: {
      'Ask the player to keep the drum perfectly still': 'The player needs to move the drum freely. Do not ask them to hold it still for a mic.',
      'Tape the drum to its support so it cannot move': 'Don’t change how the player supports the drum to fit a mic. Ask first, and raise it only if they agree.',
    },
  },
  {
    id: 's.feedback',
    observation: 'Feedback or heavy spill live',
    firstChecks: 'Monitor position, polar pattern, number of open mics, routing, gain.',
    options: ['Monitor position, pattern, open mics, routing and gain', 'Turn the wedge up so the player hears the djembe better', 'Add a second low mic for more bass in the PA'],
    correct: 'Monitor position, pattern, open mics, routing and gain',
    explain: 'Work with the PA operator to move or re-aim the mics and the monitor, or leave out the optional low mic. Avoid uncontrolled feedback.',
    why: {
      'Turn the wedge up so the player hears the djembe better': 'More monitor level means less margin before feedback.',
      'Add a second low mic for more bass in the PA': 'Each open mic adds feedback risk, especially with a lot of low-frequency gain.',
    },
  },
  {
    id: 's.contact',
    observation: 'A mic, stand or cable is in the player’s path',
    firstChecks: 'Full movement and support stability, not just the rest position.',
    options: ['Stop, mute, secure or move it; then check clearance again', 'Keep going carefully, and fix the stand once the song is over', 'Ask the player to play around the mic'],
    correct: 'Stop, mute, secure or move it; then check clearance again',
    explain: 'Clearance comes first: have the player stop before you move anything, then check again through the player’s full movement.',
    why: {
      'Keep going carefully, and fix the stand once the song is over': 'Clearance comes first: have the player stop now, before you move any mic.',
      'Ask the player to play around the mic': 'The player should not have to sit or stand unnaturally for a mic. Move it.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'k.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic setup in the order you would do them.',
    steps: [
      { text: 'Ask the player about bass, tone and slap, their posture, and how the drum is supported', early: 'Start with the player and the drum.' },
      { text: 'Choose a mic whose pattern, power, size and mount suit the drum and the show', early: 'Choose the mic once you know the part and the posture.' },
      { text: 'Have the player stop; mount the mic; check clearance from hands, knees and feet', early: 'You need a chosen mic before you can mount it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if the mic needs it', early: 'Power comes after the mic is mounted and its cable connected — with the outputs muted first.' },
      { text: 'Set input gain on the strongest bass and slap, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare positions one change at a time, at matched levels', early: 'Compare only once the level is set safely — and at matched levels, so louder does not win.' },
      { text: 'Keep the simplest setup that works, with safe clearance', early: 'Decide last, after comparing.' },
    ],
    explain: 'This is a sensible order. Before you connect or disconnect a mic or switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain on the strongest bass and slap.',
  },
];

const POWER_REASON: SetupReason = { id: 'r.power', label: 'This input gives the mic the power it needs (phantom, or none)', role: 'required', feedback: 'Say how the mic is powered: the condensers here need phantom; a dynamic needs none.' };
const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point for this kind of mic, measured from the right surface', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
const CLEAR_REASON: SetupReason = { id: 'r.clear', label: 'The mic, mount and cable stay clear of hands, knees, feet and the drum’s movement', role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' };
const BRAND_REASON: SetupReason = { id: 'r.brand', label: 'It is the brand most engineers reach for on djembe', role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' };
const BASS_REASON: SetupReason = { id: 'r.bass', label: 'It will give the most bass of any position on the drum', role: 'wrong', feedback: 'More bass does not make a setup pass, and no position always gives the most bass.' };

const setupTasks: SetupTask[] = [
  {
    id: 'k.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A solo studio performance; the djembe stands raised on foam blocks with its opening clear. Phantom power is available.',
    setups: [
      { id: 'a', label: 'One slim condenser above the outer edge, about 41 cm from the head’s center', ok: true, power: 'phantom', feedback: 'A suggested starting point that hears the whole drum and the room; phantom is available.' },
      { id: 'b', label: 'A compact dynamic close above the head, angled, plus a low mic aimed at the opening', ok: true, power: 'none', feedback: 'A suggested pair to try. Check the blend in mono; dynamics need no phantom.' },
      { id: 'c', label: 'One compact dynamic close above the head, angled, outside the hands', ok: true, power: 'none', feedback: 'One mic first — if it carries enough bass, a second is unnecessary.' },
      { id: 'd', label: 'A mic pushed into the open foot for the bass', ok: false, power: 'none', feedback: 'Never obstruct the opening.' },
      { id: 'e', label: 'A mic over the player’s side of the head, where the slaps land', ok: false, power: 'none', feedback: 'That is inside the hand path: it would be struck.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.room', label: 'In a good room, a farther top mic can blend the strokes together', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON, BASS_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point, clearance, and power that matches the mic.',
  },
  {
    id: 'k.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage; the player sits with the djembe on the floor between the knees. The spare inputs have NO phantom power.',
    setups: [
      { id: 'a', label: 'One compact dynamic close above the head, angled, outside the hands', ok: true, power: 'none', feedback: 'A stable directional top mic, clear of all movement; a dynamic needs no phantom.' },
      { id: 'b', label: 'A compact hypercardioid dynamic farther above the outer edge', ok: true, power: 'none', feedback: 'A workable top mic, and no phantom needed. Its narrow pattern helps, but farther back it hears more of the loud stage, so check spill at show level.' },
      { id: 'c', label: 'A low mic under the drum for the bass', ok: false, power: 'none', feedback: 'The drum rests on the floor: nothing goes under it.' },
      { id: 'd', label: 'A slim condenser close above the head', ok: false, power: 'phantom', feedback: 'It needs phantom power these inputs lack.' },
      { id: 'e', label: 'A mic clipped to the rope ring', ok: false, power: 'none', feedback: 'Clamp nothing to the ropes unless the clip is made for the drum and its owner approves.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Close, directional pickup helps against stage spill and feedback', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, BASS_REASON],
    explain: 'Two top-mic setups pass. What counts is the reasoning: start with one mic that is clear of the player and works without phantom power.',
  },
];

const predictions: HandLesson['predictions'] = {
  sound: { prompt: 'Before you step through: the hand pushes the head down. Where does the air in the bowl go?', options: ['Down through the waist and out of the foot', 'Up, back out through the head', 'Nowhere — the air stays still'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch the air.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the top mic from 5 cm above the head to about 40 cm away. What changes?', options: ['More of the whole drum and the room', 'More slap', 'It depends on this drum and room'], after: 'Farther tends to blend the strokes together with more room — and drums and rooms vary, so “it depends” is fair too.' },
  context: { prompt: 'This mic is aimed at the head. From which direction does it best reject the floor wedge?', options: ['Straight behind the mic', 'Toward its rear, off to one side', 'At the sides of the mic'], after: 'Now tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is a djembe?',
    options: ['A single-headed goblet drum, open at the bottom', 'A two-headed drum, played with a pair of thin sticks', 'A pair of small drums joined by a block'],
    correct: 'A single-headed goblet drum, open at the bottom',
    explain: 'A djembe is a single-headed goblet-shaped hand drum with an open lower end.',
    why: {
      'A two-headed drum, played with a pair of thin sticks': 'A djembe has one head and is played with the hands.',
      'A pair of small drums joined by a block': 'That describes bongos.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What do the ropes on a djembe do?',
    options: ['Pull the head tight: they tune it', 'Hold the carved foot onto the bowl', 'Mute the bass for a dry sound'],
    correct: 'Pull the head tight: they tune it',
    explain: 'Ropes laced between two rings pull the head tight, and that tunes the drum. Clamp nothing to them unless the clip is made for it and the owner agrees.',
    why: {
      'Hold the carved foot onto the bowl': 'This shell is carved in one piece; the ropes tune the head.',
      'Mute the bass for a dry sound': 'The ropes tension the head; they do not mute it.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'Where is a djembe’s bass stroke played?',
    options: ['Near the center, with the palm and flat fingers', 'Right at the edge, with the fingertips', 'On the rope ring, with the side of the hand'],
    correct: 'Near the center, with the palm and flat fingers',
    explain: 'The bass is struck near the center; tone and slap closer to the edge.',
    why: {
      'Right at the edge, with the fingertips': 'That is closer to how a slap is played.',
      'On the rope ring, with the side of the hand': 'The ring is not struck.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Where does a lot of the djembe’s bass leave the drum?',
    options: ['Out of the open foot, at the bottom', 'Through the gaps in the ropes on the bowl', 'Only up from the head, toward the player'],
    correct: 'Out of the open foot, at the bottom',
    explain: 'A lot of bass resonates out of the bottom of the drum.',
    why: {
      'Through the gaps in the ropes on the bowl': 'The ropes tune the head; the bass leaves through the open foot.',
      'Only up from the head, toward the player': 'The head radiates the slaps and tones; much of the bass leaves at the bottom.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'The djembe rests flat on the floor. Where can a low mic go?',
    options: ['Nowhere under it — keep one good top mic', 'Under the foot, slid in from the side of it', 'Inside the bowl, through the opening'],
    correct: 'Nowhere under it — keep one good top mic',
    explain: 'When the drum rests on the floor, do not place a mic underneath it, and do not prop the drum up for a mic. Keep one well-placed top mic.',
    why: {
      'Under the foot, slid in from the side of it': 'That blocks the opening of a drum resting on the floor.',
      'Inside the bowl, through the opening': 'Nothing goes into the drum.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: 'Your mic is rated to a very high maximum SPL. What does that tell you about sitting beside the djembe through a long soundcheck?',
    options: ['Nothing — that is the mic’s distortion limit, not a hearing limit', 'It is safe for a while, as long as the drum stays below the mic’s rating', 'It is safe as long as the mic is nearer the drum than you'],
    correct: 'Nothing — that is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where the person listens.',
    why: {
      'It is safe for a while, as long as the drum stays below the mic’s rating': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      'It is safe as long as the mic is nearer the drum than you': 'Where the mic sits says nothing about your ears. Measure where the person listens, and keep levels and time down.',
    },
  },
];

const zoneStart = (id: string) => DJ_ZONES.find((z) => z.id === id)!.start;

export const M05_LESSON: HandLesson = {
  id: 'M05',
  labId: 'drums',
  title: 'Djembe',
  subtitle: 'A goblet drum: one mic above first, a low mic only if it helps',
  noun: { one: 'djembe', many: 'djembes' },
  copy: handCopy(DJ_WORDS),
  model: DJ_MODEL,
  micTypeIds: ['hdDynCard', 'hdDynHyper', 'hdSdc'],
  zones: DJ_ZONES,
  setupPairs: [{ label: 'A close top mic and a low mic (raised)', A: { zone: 'dj.top.near', typeId: 'hdDynHyper', pattern: 'hypercardioid' }, B: { zone: 'dj.bottom.near', typeId: 'hdDynHyper', pattern: 'hypercardioid' }, variants: ['raised'] }],
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A djembe is a single-headed, goblet-shaped hand drum with an open lower end: a goat-skin head, rope-tuned, on a carved shell that narrows to a waist and flares into a foot.', src: 'MEINL-HDJ500' },
    { title: 'WHERE YOU MEET IT', text: 'In West African music and far beyond it — solo, in groups and in bands, in the studio and on stage. A player may stand, sit with the drum between the knees, hold or tilt it, or use a stand.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Three contrasting sounds: a deep bass, a ringing open tone and a sharp slap. Whether one mic carries all three is the first question.', src: 'MEINL-HDJ500' },
    { title: 'ITS SIZE', text: 'Heads are commonly about 12–15 in across, on drums about 23–25 in tall. This lab draws a 12½ in head on a drum about 24 in tall.', src: 'WP-DJEMBE' },
  ],
  sound: {
    stages: [
      { title: 'The hand strikes', text: 'The hand strikes the head — the palm and flat fingers near the center for a bass stroke, closer to the edge for a tone or a slap. That brief contact is where the ATTACK begins.' },
      { title: 'The head is pushed in', text: 'The head bows down into the drum, most at the center and not at all at the rim. This is its lowest vibration shape, with the movement drawn many times larger than it really is. Then the head springs back and rings.' },
      { title: 'The air is pushed down', text: 'The head pushes the air in the bowl down through the narrow waist toward the foot. Here the drum rests on the floor, with its opening right against it.', ported: 'The head pushes the air in the bowl down through the narrow waist and out of the open foot. At the same moment, the air above the head thins out. So a mic at the foot hears a push while a mic above the head hears a pull. With the drum raised, the opening is clear of the floor.' },
      { title: 'Sound leaves the drum', text: 'Sound leaves from the head — the slaps and tones — and around the foot, where the opening meets the floor. The air in the bowl sets the deep bass note.', ported: 'Sound leaves from the head — the slaps and tones — and out of the open foot, where a lot of the bass resonates. The air in the bowl sets the deep bass note.' },
    ],
    attack: 'The start of the sound: the hand on the head. A mic close above the head and facing it tends to hear more of the slaps and tones. If it is very close, it can exaggerate the sound of the hand hitting the skin.',
    body: 'The deep bass: the air in the bowl resonating through the waist and the open foot. Its pitch is set mostly by the shell’s size and shape, much less by the skin’s tension. A lot of the bass leaves through the bottom. These are tendencies, so check them by ear.',
    head: { diameterMm: D.headD.mm, rods: 0, label: '12½ in goat-skin head, seen from above', strikeSrc: 'WP-DJEMBE' },
  },
  setting: {
    items: [
      { id: 'drums', label: 'the djembe (the same drum shown on every page)', short: 'DJEMBE', note: 'Upright on the floor here — or raised on foam blocks so its opening is clear.', prov: { kind: 'sourced', src: 'MEINL-HDJ500', quote: 'Head Diameter: 12.5"' }, tag: 'THE DRUM', scene: 'all' },
      { id: 'player', label: 'the player', short: 'PLAYER', note: 'Hands, wrists, knees, legs, feet — and the drum itself if they tilt it. Keep all your gear out of the space they move through, and keep out anything that could fall or pivot toward the player.', prov: { kind: 'illustrative', reason: 'a player behind the drum; no source gives the reach' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'kit', label: 'the drum kit', short: 'DRUM KIT', note: 'A loud neighbor that reaches a distant or low djembe mic.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'bass', label: 'the bass amp', short: 'BASS AMP', note: 'Low-frequency spill — especially into a low mic.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'perc', label: 'other percussion', short: 'PERCUSSION', note: 'More distance or a lower mic brings in other percussion too.', prov: { kind: 'illustrative', reason: 'a typical percussion setup; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'vox', label: 'a vocal mic', short: 'VOCAL MIC', note: 'Another open mic that hears the djembe.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'OPEN MIC', scene: 'all' },
      { id: 'wedge', label: 'the player’s floor wedge', short: 'WEDGE', note: 'In front of the player, facing them. A low mic near it hears the monitor as well as the drum.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'sidefill', label: 'a side fill', short: 'SIDE FILL', note: 'A loud monitor at the side of the stage.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'A live mono PA may need one reliable, focused feed rather than two mics.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a good room a farther mic includes more of the whole drum — and of the room and the floor’s reflection.', prov: { kind: 'illustrative', reason: 'a generic room; no source gives its size' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: a floor wedge, loud neighbors and the PA. Start with a stable directional top mic, and check it with the show’s actual monitors and PA routing. Add a low mic only if the bass cannot be captured otherwise and the feedback margin permits.',
    studio: 'STUDIO: start with one stable upper or front mic and listen to the whole phrase. Add a low mic only if it clearly helps you control the bass. The room and the floor’s reflection are part of the sound. If you use two mics, blend them and check the result in mono.',
  },
  diagnostic,
  practice: {
    task: 'Choose a setup for a given drum and performance, describe an alternative, and explain what would justify a second, lower mic. With a real drum and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'drum', label: 'Drum (head size, height, support)', kind: 'text' },
      { id: 'posture', label: 'Posture', kind: 'choice', choices: ['standing', 'seated, between the knees', 'tilted', 'on a support', 'on a stand'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['compact dynamic', 'small condenser', 'other'] },
      { id: 'pattern', label: 'Pattern', kind: 'text' },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, and from which point', kind: 'text' },
      { id: 'aim', label: 'Aim', kind: 'text' },
      { id: 'notes', label: 'Bass, tone and slap as heard (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The waist, foot and opening sizes — drawing defaults; the bowl’s depth — a build default for the owner.', dims: ['waistD', 'footD', 'openingD', 'bowlDepth'] },
    { text: 'The rope ring’s size and the lacing pattern — drawing defaults, never stated.', dims: ['ringT', 'ringRise'] },
    { text: 'The raised support’s height — a build default (200 mm), chosen so a mic fits underneath.', dims: ['support'] },
    { text: 'The hands’ envelope — ILLUSTRATIVE, for the owner to approve.', dims: ['handsUp'] },
    { text: 'What a “40–60 degree angle” is measured from is not stated; the lab measures it from straight down. A tilted posture is described, not drawn.', dims: [] },
  ],
  live: {
    wedges: [
      { id: 'wedge', label: 'the player’s floor wedge, in front of the drum, facing them', short: 'WEDGE', p: { x: 1000, y: 0, z: 0 }, lift: 150, faces: { x: -1, y: 0, z: 0 }, note: 'Below the mic, on the audience side. A mic aimed at the head points away from it, so an off-axis null can help.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
      { id: 'sidefill', label: 'a side fill at the side of the stage, facing across', short: 'SIDE FILL', p: { x: -250, y: 0, z: -1900 }, lift: 1100, faces: { x: 0, y: 0, z: 1 }, note: 'Off to the side of the mic: one null cannot face every monitor — distance, level and fewer open mics matter too.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
    ],
  },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. The examples here are different cases: mics very close and quite far, and both top and bottom mics. Test one mic before adding another. Every drum, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: mic patterns and the two-mic comb filter as textbook shapes, and head motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  hand: {
    drum: DJEMBE,
    shellLook: 'goblet',
    headLook: 'goat',
    tool: 'hand',
    variantKey: 'SETUP',
    figure: { view: 'side', badge: 'A djembe — a 12½ in goat-skin head on a carved, rope-tuned goblet — seen from the player’s right', label: 'Side view of a djembe standing on the floor: a goat-skin head on a carved wooden bowl, rope tuning laced between two rings, a narrow waist and a flaring foot open at the bottom.' },
    partsBadge: 'A djembe · tap a part to name it',
    partsPrompt: 'Tap any part — or step through PART — to see what it is and what it does. Switch SETUP to raise the drum on foam blocks. There is nothing to answer on this step.',
    partsNote: 'The hands strike the head; the air in the bowl and the open foot carry the deep bass. The next page shows how.',
    soundBadge: 'The order of events, not their speed · head motion drawn much larger than it really is · silent',
    faceLabel: 'the head',
    strikeWord: 'HAND',
    face: { kind: 'rope', lugs: 0 },
    facePoints: [
      { id: 'c', label: 'CENTER', frac: 0, blurb: 'The exact center — where the bass is played.' },
      { id: 'h', label: 'HALFWAY', frac: 0.5, blurb: 'Halfway from the center to the edge.' },
      { id: 'e', label: 'NEAR THE EDGE', frac: 0.82, blurb: 'Closer to the edge — where tones and slaps are played.' },
    ],
    openEnd: { default: false, raised: true },
    strokes: {
      title: 'Bass, tone and slap',
      intro: 'Switch STROKE and watch the bars: they show how strongly a hit at that stroke’s spot drives each of the head’s vibration shapes. This is only the physics; how each stroke really sounds is up to the player.',
      badge: 'A simplified head · where the hand lands, drawn at a typical spot · bars = how strongly that spot drives each shape',
      items: [
        { id: 'bass', label: 'BASS', short: 'BASS', frac: 0.12, tool: 'palm', text: 'The palm and flat fingers near the center. The deep note itself comes from the air in the bowl. Its pitch is set mostly by the shell’s size and shape, much less by the skin’s tension.' },
        { id: 'tone', label: 'TONE', short: 'TONE', frac: 0.82, tool: 'fingers', text: 'Closer to the edge, with most of the fingers and the edge of the palm on the skin: a ringing open tone.' },
        { id: 'slap', label: 'SLAP', short: 'SLAP', frac: 0.82, tool: 'tips', text: 'Closer to the edge, with only the edge of the palm and the fingertips: a sharp, cutting slap.' },
      ],
      note: 'A tone and a slap land in about the same place: what differs is how much of the hand meets the skin — which this simplified head cannot show. Ask the player to play all three.',
    },
    soundReveal: 'The head moving down pushes the air in the bowl down through the waist toward the open foot — that is where a lot of the bass leaves.',
    plan: {
      box: { u0: -2600, u1: 2300, v0: -2000, v1: 1600 },
      things: [
        { id: 'drums', kind: 'drums', u: 0, v: 0, scene: 'all' },
        { id: 'player', kind: 'player', u: -460, v: 0, scene: 'all' },
        { id: 'kit', kind: 'kit', u: -1550, v: -700, scene: 'all' },
        { id: 'bass', kind: 'amp', u: -1450, v: 900, face: 0, scene: 'all' },
        { id: 'perc', kind: 'perc', u: -420, v: 700, scene: 'all' },
        { id: 'vox', kind: 'micstand', u: 680, v: -680, scene: 'all' },
        { id: 'wedge', kind: 'wedge', u: 1000, v: 0, face: Math.PI, scene: 'stage' },
        { id: 'sidefill', kind: 'sidefill', u: -250, v: -1150, face: Math.PI / 2, scene: 'stage' },
        { id: 'audience', kind: 'audience', u: 1750, v: 0, scene: 'stage' },
        { id: 'room', kind: 'room', u: 0, v: 0, scene: 'studio' },
      ],
      cue: {
        wall: 'v1',
        hubAt: 1200,
        stations: [
          { of: 'player', at: { u: -500, v: -580 }, via: [{ u: -670, v: -580 }] },
          { of: 'kit', at: { u: -2315, v: -250 } },
          { of: 'vox', at: { u: 230, v: -1130 }, via: [{ u: 1000, v: -1130 }] },
        ],
      },
      badge: 'The band from above · a typical layout · the player at the left, the audience to the right',
      looking: 'Plan view · the band from above · the player behind the djembe',
      prompt: 'Tap anything around the djembe — or step through ITEM — to see what it means for a djembe mic. There is nothing to answer yet.',
      intro: 'The djembe stands in front of the player, with louder neighbors around it. Almost everything near it is either the player’s space or a source of spill.',
      label: 'The band from above: the djembe in the middle with the player behind it, a drum kit and a bass amp behind the player, other percussion to the player’s right and a vocal mic in front.',
    },
    before: {
      ask: 'Ask the player to play bass, tone, slap and the whole phrase as softly and as loudly as they will in the performance, and to show you every posture and movement: standing, sitting with the drum between the knees, holding or tilting it, or using a stand. Note whether the opening stays clear and how the drum is supported.',
      asIs: 'Never require the player to sit or stand unnaturally for a mic, alter how they support the drum, prop it up in an unsafe way or block its opening just to copy a mic setup.',
    },
    worked: { default: 'dj.top.near' },
    clearWords: 'Clear of every slap and stroke, the wrists and knees, the feet — and the drum itself if it tilts. Clearance comes first, before any suggested distance — and the player stops before a real mic moves.',
    ideas: {
      hdDynCard: 'Ideas to try with this kind of mic: one stable mic above the head, outside the hands — then move it farther back or angle it differently, one change at a time, and decide whether one mic is enough.',
      hdDynHyper: 'Ideas to try with this kind of mic: close above the head for slap and tone, or — with the drum raised — low beside it, aimed at the opening. Its short body fits low positions.',
      hdSdc: 'Ideas to try with this kind of mic: above the outer edge, about 41 cm from the head’s center, pointing across it — more of the whole drum and the room. Check the bass it already carries.',
    },
    placeLearn: [
      'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic. The two top positions, one very close and one quite far, are examples from different setups, not rules. You can use the low and under positions only when the drum is raised clear of the floor.',
      'Change one variable at a time while the player plays the same full passage. Moving closer picks up more direct sound, but it can exaggerate the sound of the hand hitting the skin. Backing off in a good room blends the strokes together and picks up more of the room and the band. The same angle will not give the same sound on every drum or with every mic pattern.',
      'Clearance comes first. Stop the player before moving any mic, stand, cable or support. Map the space the hands, wrists, knees, legs and drum move through; keep the low mic and cable out of foot traffic and from under an unstable instrument. Keep-clear areas appear as the mic gets close and show roughly where to keep clear. If a move is stopped, they turn red and give the reason.',
      'A low mic is an extra for the bass. It often sounds narrower, with less detail from the hands, so it is not enough as the only mic. If there is no safe, repeatable low position, keep one well-placed top or front mic.',
    ],
    context: {
      pose: { ...zoneStart('dj.top.near'), el: -30 },
      looking: 'Side view · a mic close above the head on the audience side, aimed back across it',
      prompt: 'The wedge stays where the player needs it. Tilt the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still faces the head.',
      learn: [
        { title: 'HOW MUCH ROOM', text: 'Studio: start with one stable upper or front mic and listen to the whole phrase; the room and the floor’s reflection shape the sound. Live: a directional mic fairly close, outside all hand motion.' },
        { title: 'HOW MANY MICS', text: 'Studio: a low mic only if it clearly helps you control the bass. Live: every extra open mic and every low-frequency boost lowers the level you can reach before feedback, so add the low mic only if the margin permits.' },
        { title: 'WHAT THE PART NEEDS', text: 'For a solo djembe, you might want more of the room in the sound; a live mono PA might need one reliable, focused feed.' },
        { title: 'MOUNTING', text: 'Never fix a freely played drum in place to suit a mic. Check whether a mic on a fixed stand stays aimed at the drum through the whole performance, and test the full movement.' },
      ],
      closing: 'Feedback is a loop of microphone, loudspeaker, room and gain. A cardioid rejects most straight behind, where supercardioids and hypercardioids have a small rear lobe; a bottom mic near a floor wedge hears the monitor too. Check at the intended level with the PA operator, and avoid uncontrolled feedback.',
    },
    pairs: [
      {
        id: 'close',
        label: 'Close top and low (raised)',
        blurb: 'A mic close above the head and a low mic aimed at the opening hear different parts of the drum, and the sound reaches them at different times. The drum is raised for this pair.',
        variant: 'raised',
        A: { typeId: 'hdDynHyper', pattern: 'hypercardioid', pose: zoneStart('dj.top.near') },
        B: { typeId: 'hdDynHyper', pattern: 'hypercardioid', pose: zoneStart('dj.bottom.near') },
        source: 'r.head',
      },
      {
        id: 'far',
        label: 'Far top and under (raised)',
        blurb: 'A mic above the outer edge and one under the drum. The top mic sits farther from the head than in the close pair, and the under mic sits below the opening, just above the floor.',
        variant: 'raised',
        A: { typeId: 'hdSdc', pattern: 'cardioid', pose: zoneStart('dj.top.far') },
        B: { typeId: 'hdSdc', pattern: 'cardioid', pose: zoneStart('dj.bottom.under') },
        source: 'r.head',
      },
    ],
    pairLearn: [
      'The upper and lower mics hear different parts of the drum’s sound. The sound reaches them at different times, and the air may push them in opposite directions. Bring up the upper mic alone, then the lower at a musically useful level; test bass, tones and slaps in mono — not just one stroke.',
      'If the blend loses body or changes attack, move or re-aim one mic, compare both settings of the polarity switch, and evaluate again with any other open mics. Flipping the low mic is a common first thing to try, because the two signals usually start out opposite in polarity. Keep the flip only if it sounds better in mono, at matched level.',
      'What you just saw: sound reaches two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. A 180° polarity flip swaps the notches and peaks; it does not remove the travel-time difference or align every frequency.',
    ],
    pairWarn: 'The notch POSITIONS follow from the arrival-time difference; their DEPTH depends on the two levels, which this model takes from distance alone (1/r) — that does not hold this close to a drumhead, so treat the depths as a rough guide only. Judge the pair by ear, in mono, at matched levels.',
  },
};

/** Kept for the art and the tests. */
export const DJEMBE_HEAD_Y = HEAD_Y;
