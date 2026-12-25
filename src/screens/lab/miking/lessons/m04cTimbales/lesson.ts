/**
 * M04c TIMBALES — the lesson's pages as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Timbales-Miking-Technique-Research.txt,
 * "L<n>" in COMMENTS only) with the fixes logged in CORRECTIONS_LOG.md (TB-…).
 * The lesson gives no numeric positions; the starting points are the
 * research folder's regions (drawing defaults for "just above" / "beneath"),
 * in the starting-points voice (owner ruling 2026-10-04).
 * The practice page is the shared PPractice: its ids (k.prac.*, k.mix.*) are
 * that page's contract.
 */
import type { DiagnosticItem, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import { micRatingCheck } from '../../engine/model/sharedItems.ts';
import { handCopy, type HandLesson } from '../shared/handdrums/family.ts';
import { TIMB_MODEL, TIMB_WORDS } from './geometry.ts';
import { HEAD_Y, LARGE, SMALL, TIMB_DIMS as D, TIMB_ZONES } from './model.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the timbales',
    goal: 'Get to know a pair of timbales — what they are, where you meet them, what they do in the music, and their parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A pair of shallow, single-headed drums on a stand, usually with metal shells (brass here). They are played with sticks on the heads, the rims and the shells, and a bell often sits on a bracket too. Ask which surfaces the part uses.',
  },
  sound: {
    title: 'How they make their sound',
    goal: 'See how a stick stroke becomes sound, where it leaves the drum, and how the head, the rim and the shell differ.',
    credit: { scenarios: ['tb.snd.1', 'tb.snd.2', 'tb.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'The head gives the drum tone; a rimshot adds the rim; the cáscara is the brass shell ringing — a metal sound. A mic tends to hear more of whichever surface it is near and facing, so check it by ear.',
  },
  setting: {
    title: 'Where they sit',
    goal: 'Know where the timbales sit in a band, the player’s stick space, the accessories, and what a stage and a studio add — and what to do before you place any mic.',
    credit: { scenarios: ['tb.set.1', 'tb.set.2', 'tb.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The sticks reach above both heads, around the shells and to the accessories: no stand, boom or cable goes there. Bells and cymbals are loud neighbors, and every timbale mic hears them. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the pair by its properties — pattern, power, size, mount and the level it can take — not by its brand.',
    credit: { scenarios: ['tb.mic.1', 'tb.mic.2', 'tb.mic.3', 'tb.mic.4', 'tb.rec.1'], note: 'Answer the five checks (one goes back to how the timbales make their sound).' },
    takeaway: 'A mic type alone does not guarantee warmth, isolation, peak handling or safety from a stick. A pad after an overloaded mic cannot remove the distortion, so check the mic with the strongest rimshot and bell.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — one mic above the pair, between the shells, under each drum, or a clip-on per drum — out of every stick path; then move the mic and see what changes.',
    credit: { scenarios: ['tb.place.1', 'tb.place.2', 'tb.place.3', 'tb.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'Top and shell positions favor different surfaces: heads and rimshots above, the cáscara near the shells. Bring in a separate mic only when the part clearly needs it, and never put one right above a rimshot target.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so the direction it rejects most faces the floor wedge — and know what a pattern cannot do against a ringing bell.',
    credit: { scenarios: ['tb.ctx.1', 'tb.ctx.2', 'tb.ctx.studio', 'tb.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: tilt the mic (or change its pattern) until the floor wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Place monitors to suit the mic’s actual pattern: a cardioid rejects most straight behind, but a supercardioid picks up a little there. No null or EQ move removes a nearby ringing bell at every frequency. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'With a mic on each drum, see how the arrival-time difference places comb-filter notches — and what polarity does and does not change.',
    credit: { scenarios: ['tb.two.1', 'tb.two.2', 'tb.two.3', 'tb.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Both mics hear both drums and the bell, but at different times. Flipping polarity does not change when sound arrives, and there is no fixed “correct” polarity for every rig. Add channels one at a time, in mono.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the part, the aim, the accessories, the gain and the open channels before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say what would justify another channel.',
    credit: { scenarios: ['k.prac.order', 'k.prac.gain', 'k.prac.setup1', 'k.prac.setup2', 'k.prac.3', 'k.mix.1', 'k.mix.2', 'k.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs real drums.' },
    takeaway: 'To pass, keep safe clearance from the sticks, get power and gain right for the strongest rimshot, balance the heads, rims, cáscara and bell, and check in mono. More than one setup can pass.',
  },
};

/* Lesson refs (comments only): tb.set.* L6-L8, L24-L26 · tb.snd.* L6, LP-257 ·
 * tb.mic.* L15-L16, L25 · tb.place.* L12-L14 · tb.ctx.* L17-L23 ·
 * tb.two.* L27-L28 · practice L29-L41. */
const scenarios: MikingScenario[] = [
  {
    id: 'tb.set.1',
    page: 'setting',
    prompt: 'Before you place a stand, the player shows you their widest strokes. What do you need to leave room for?',
    options: ['Heads, rims, shells and accessories, and moving between them', 'Only the heads, since that is where most of the strokes land', 'Only the bell, since it is the highest thing on the stand'],
    correct: 'Heads, rims, shells and accessories, and moving between them',
    explain: 'The space the sticks reach covers both heads, the outside of the shells and the accessories. Keep every mic and boom outside all of it — and avoid anything that could drop onto the player.',
    why: {
      'Only the heads, since that is where most of the strokes land': 'Rimshots, the cáscara on the shells and the bell all need room too.',
      'Only the bell, since it is the highest thing on the stand': 'The bell is one target among several: heads, rims and shells need clearance too.',
    },
  },
  micRatingCheck({ id: 'tb.set.2', page: 'setting', mic: 'timbale mic', loudest: 'the hardest rimshot' }),
  {
    id: 'tb.set.3',
    page: 'setting',
    prompt: 'A cowbell sits on the bracket between the drums. What is worth asking the player about it?',
    options: ['Whether the part uses it, and how loud it is played', 'Whether it can be taken off the stand for the show tonight', 'Which brand of bell it is, to match the mic'],
    correct: 'Whether the part uses it, and how loud it is played',
    explain: 'Ask which surfaces and mounted items the player uses in the whole passage. A loud bell spills into every timbale mic; reposition it only with the player’s approval.',
    why: {
      'Whether it can be taken off the stand for the show tonight': 'The setup is the player’s. Find out what the part needs before changing anything.',
      'Which brand of bell it is, to match the mic': 'The brand of the bell does not decide the mic. What matters is how the bell is used and how loud it is.',
    },
  },
  {
    id: 'tb.snd.1',
    page: 'sound',
    prompt: 'A cáscara pattern is played on the side of the brass shell. What makes that sound?',
    options: ['The metal shell itself, ringing as a solid body', 'The head, pushed by the stick through the shell', 'The air leaving the open lower end'],
    correct: 'The metal shell itself, ringing as a solid body',
    explain: 'The head is a membrane: a thin skin that vibrates. The shell and the rim are solid metal and ring on their own. When the part uses them, the mic needs to pick them up too.',
    why: {
      'The head, pushed by the stick through the shell': 'The stick on the shell sets the shell ringing; the head is a different source.',
      'The air leaving the open lower end': 'The open end carries part of the head’s sound. The cáscara is the metal shell ringing.',
    },
  },
  {
    id: 'tb.snd.2',
    page: 'sound',
    prompt: 'A rimshot strikes the head and the rim together. What part of that does the simplified head picture show?',
    options: ['The head driven near its edge — not the rim’s own ring', 'Everything: the rim and the head ring as one surface', 'Nothing: a rimshot lands on the rim and misses the head'],
    correct: 'The head driven near its edge — not the rim’s own ring',
    explain: 'Near the edge the stick drives more of the head’s higher shapes, the ones with still lines across the head. The metal rim adds its own ring, which this head picture does not show.',
    why: {
      'Everything: the rim and the head ring as one surface': 'The rim is metal and rings on its own; the head model shows only the head.',
      'Nothing: a rimshot lands on the rim and misses the head': 'A rimshot strikes the head and the rim together.',
    },
  },
  {
    id: 'tb.snd.3',
    page: 'sound',
    prompt: 'Some of the head’s sound leaves from the top of the head. Where else does it leave the drum?',
    options: ['Through the open lower end of the shell', 'Through the cowbell on the bracket', 'Nowhere — the shell is closed underneath'],
    correct: 'Through the open lower end of the shell',
    explain: 'The head pushes the air in the shallow shell down and out of the open lower end — which is why miking the pair from beneath is another idea to try.',
    why: {
      'Through the cowbell on the bracket': 'The bell is a separate instrument that spills into the mics; it does not carry the head’s sound.',
      'Nowhere — the shell is closed underneath': 'Timbale shells are open at the bottom.',
    },
  },
  {
    id: 'tb.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A shared mic above the heads loses the cáscara. Why might that be?',
    options: ['The cáscara is the shell ringing, off to the side of the mic', 'The cáscara leaves only through the open lower end', 'The cáscara is too quiet for a mic above the heads to pick up'],
    correct: 'The cáscara is the shell ringing, off to the side of the mic',
    explain: 'A top mic faces the heads; the shell rings at the side. Try aiming the mic sideways, toward the part of the shell being struck, while it stays clear of the sticks. Or add a separate mic nearer the shells.',
    why: {
      'The cáscara leaves only through the open lower end': 'The shell itself rings; it radiates from its sides.',
      'The cáscara is too quiet for a mic above the heads to pick up': 'It is often clearly audible; the mic’s aim and position decide how much it hears.',
    },
  },
  {
    id: 'tb.mic.1',
    page: 'microphone',
    prompt: 'The only spare input has no phantom power. Which of this page’s mic types can you still use?',
    options: ['The two compact dynamics: neither needs power', 'The clip-on mic, since it is so small and light', 'The slim condenser, if you keep it farther away'],
    correct: 'The two compact dynamics: neither needs power',
    explain: 'Dynamic mics need no power. The clip-on mic and the slim condenser are condensers and need phantom power.',
    why: {
      'The clip-on mic, since it is so small and light': 'Size does not decide power: the clip-on mic is a condenser and needs phantom power through its adapter.',
      'The slim condenser, if you keep it farther away': 'Distance does not change what this condenser needs: it still needs phantom power.',
    },
  },
  {
    id: 'tb.mic.2',
    page: 'microphone',
    prompt: 'A sharp rimshot distorts. You add a pad on the mixer channel. Is it fixed?',
    options: ['Not if the mic itself is overloading — a later pad cannot repair it', 'Yes — a pad on the mixer channel removes the distortion that came before it', 'Yes, as long as the fader is also pulled down a little'],
    correct: 'Not if the mic itself is overloading — a later pad cannot repair it',
    explain: 'Set gain and pads for the strongest real rimshot and bell, checking the mic, the preamp and later stages. A pad after an overloaded mic cannot repair distortion made there.',
    why: {
      'Yes — a pad on the mixer channel removes the distortion that came before it': 'A pad lowers what reaches the next stage; it cannot undo distortion that already happened in the mic.',
      'Yes, as long as the fader is also pulled down a little': 'The fader comes later still: it makes distortion quieter, not cleaner.',
    },
  },
  {
    id: 'tb.mic.3',
    page: 'microphone',
    prompt: 'Is a clip-on mic automatically safer on a timbale than a stand mic?',
    options: ['No — it can be struck, pass on vibration or loosen', 'Yes — a clip keeps the mic out of the stick path', 'Yes — a clip-on mic is too small to be hit'],
    correct: 'No — it can be struck, pass on vibration or loosen',
    explain: 'A clip-on is not automatically safer: a stick can hit it, it can pass on vibration, and its clip can come loose. Use compatible clips only, with permission, and recheck after the player has played the full passage.',
    why: {
      'Yes — a clip keeps the mic out of the stick path': 'Where it is clipped decides that — and a rim is close to rimshots.',
      'Yes — a clip-on mic is too small to be hit': 'Small mics can still be struck; check every stroke.',
    },
  },
  {
    id: 'tb.mic.4',
    page: 'microphone',
    prompt: 'A compact dynamic is suggested for close stage work, a condenser for a broader view. What decides the choice?',
    options: ['The model’s pattern, size, mount, power and peak level for this job', 'The type alone: dynamics are rugged and condensers are more natural', 'The brand the band happened to use on its last tour'],
    correct: 'The model’s pattern, size, mount, power and peak level for this job',
    explain: 'Check the specifications of the actual model. A mic type alone does not guarantee warmth, isolation, clean sound on every peak or safety from a stick.',
    why: {
      'The type alone: dynamics are rugged and condensers are more natural': 'Those are stereotypes to test. The specific model’s properties decide.',
      'The brand the band happened to use on its last tour': 'One band’s tour shows one workable choice, not a rule.',
    },
  },
  {
    id: 'tb.place.1',
    page: 'placement',
    prompt: 'In your one shared mic, the 15 in drum dominates the 14 in. What do you try first?',
    options: ['Shift or aim the mic toward the quieter drum, then listen', 'Turn the gain up until the 14 in comes through clearly', 'Ask the player to play the 15 in more softly all night'],
    correct: 'Shift or aim the mic toward the quieter drum, then listen',
    explain: 'Moving a mic toward one drum tends to raise that drum relative to the other. If one mic still cannot balance them, use a separate mic on each drum.',
    why: {
      'Turn the gain up until the 14 in comes through clearly': 'Gain lifts both drums together; the balance stays the same.',
      'Ask the player to play the 15 in more softly all night': 'How to play the part is the player’s choice. Balance the drums with the mic’s position.',
    },
  },
  {
    id: 'tb.place.2',
    page: 'placement',
    prompt: 'Where should a mic NOT go, whatever it sounds like?',
    options: ['Immediately above a common rimshot target', 'Above the pair on the audience side', 'Between the shells on the audience side'],
    correct: 'Immediately above a common rimshot target',
    explain: 'A rimshot target is in the stick path: a mic there will be struck. Start outside the whole stick arc.',
    why: {
      'Above the pair on the audience side': 'That is a suggested starting region, outside the stick path.',
      'Between the shells on the audience side': 'That is another starting region to try — if the mount is secure.',
    },
  },
  {
    id: 'tb.place.3',
    page: 'placement',
    prompt: 'One idea puts a mic “right between the shells”, with no distance or aim given. Is it worth trying?',
    options: ['Yes — for more shell sound, if you secure it and listen', 'No — without a distance or an aim, it cannot be placed', 'Yes — it captures the heads and the cáscara equally well'],
    correct: 'Yes — for more shell sound, if you secure it and listen',
    explain: 'There is no set pattern, distance or aim for it. Try it as a way to hear more of the shells, keep it secure and out of every stick path, and check that the heads and rimshots stay usable.',
    why: {
      'No — without a distance or an aim, it cannot be placed': 'A region is enough to start with: place the mic safely, then move it and listen.',
      'Yes — it captures the heads and the cáscara equally well': 'It can favor the cáscara and the shells; check the heads and rimshots by ear.',
    },
  },
  {
    id: 'tb.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · You move a stand to reach a new zone. What must the mic, boom and cable stay clear of?',
    options: ['Every stick stroke: heads, rims, shells, bell', 'The front of the pair, so the audience can see', 'The bell only, as it is the loudest thing there'],
    correct: 'Every stick stroke: heads, rims, shells, bell',
    explain: 'Stop the player, move the stand, and keep everything outside the whole space the sticks reach — and put nothing where it could drop onto the player.',
    why: {
      'The front of the pair, so the audience can see': 'How it looks is not what matters for safety. The space the sticks reach is.',
      'The bell only, as it is the loudest thing there': 'Every surface the sticks reach needs clearance, not only the bell.',
    },
  },
  {
    id: 'tb.ctx.1',
    page: 'context',
    prompt: 'On stage, an overhead mic above the percussion picks up the bells. Does it belong in the player’s wedge mix?',
    options: ['Not necessarily — decide monitor feeds with the system operator', 'Yes — each open mic on stage belongs in the player’s own wedge mix', 'Yes, as long as the wedge is turned down a little'],
    correct: 'Not necessarily — decide monitor feeds with the system operator',
    explain: 'An overhead mic that helps a recording or the main PA may not be needed in a nearby wedge, or may cause a problem there. Decide monitor feeds with the operator, and avoid uncontrolled feedback.',
    why: {
      'Yes — each open mic on stage belongs in the player’s own wedge mix': 'Each mic in a wedge mix adds feedback risk and spill. Send only what the player needs.',
      'Yes, as long as the wedge is turned down a little': 'Turning down helps, but the first question is whether the feed is needed at all.',
    },
  },
  {
    id: 'tb.ctx.2',
    page: 'context',
    prompt: 'A loud bell rings close to the timbale mic. Will a cardioid’s null, or an EQ cut, remove it?',
    options: ['Not at every frequency — reposition with the player, or mic it separately', 'Yes — aim the null at the bell and it disappears', 'Yes — one narrow EQ cut on the timbale channel removes the bell completely'],
    correct: 'Not at every frequency — reposition with the player, or mic it separately',
    explain: 'No cardioid null or EQ move removes a nearby ringing bell at every frequency. Discuss the bell’s position with the player, or re-aim the mic. Give the bell its own mic only if the part needs it.',
    why: {
      'Yes — aim the null at the bell and it disappears': 'Real nulls are shallower than drawn and change with frequency; a close, loud bell still spills.',
      'Yes — one narrow EQ cut on the timbale channel removes the bell completely': 'A bell has many frequencies, shared with the drums; a cut cannot take out only the bell.',
    },
  },
  {
    id: 'tb.ctx.studio',
    page: 'context',
    prompt: 'You are recording a lot of percussion in a studio. When is a separate shell or overhead mic worth a channel?',
    options: ['When the shell part or the bells cannot be balanced otherwise', 'Whenever a channel is spare on the mixer, just in case', 'When the engineer wants more options for the mix later'],
    correct: 'When the shell part or the bells cannot be balanced otherwise',
    explain: 'Get a good sound from the timbales alone first. Add a shell or overhead mic only for a clear need. Then check the mix in mono, and listen for bleed and for the bell coming through several mics.',
    why: {
      'Whenever a channel is spare on the mixer, just in case': 'A spare channel is not a reason: every extra open mic picks up the same sounds again.',
      'When the engineer wants more options for the mix later': 'Every extra mic adds spill and can interact with the others. Add one only for a real need.',
    },
  },
  {
    id: 'tb.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · On metal-shell timbales, which part of the sound comes from solid metal, not from the head?',
    options: ['The cáscara on the shell, and the rim', 'The open tone of the 15 in head', 'The air leaving the open lower end'],
    correct: 'The cáscara on the shell, and the rim',
    explain: 'The head is the membrane; the shell and the rim are solid metal and ring on their own — and the bell is a separate instrument altogether.',
    why: {
      'The open tone of the 15 in head': 'That is the membrane — the head itself.',
      'The air leaving the open lower end': 'That carries part of the head’s sound.',
    },
  },
  {
    id: 'tb.two.1',
    page: 'twoMic',
    prompt: 'You flip the polarity of mic B. What happens to the arrival-time difference?',
    options: ['Nothing: polarity flips the sign; the delay stays the same', 'It drops to zero, so the two arrivals now line up perfectly', 'The delay is cut in half: the flipped copy cancels half of it'],
    correct: 'Nothing: polarity flips the sign; the delay stays the same',
    explain: 'Flipping polarity does not change the timing. It reverses the sign of the signal; the delay stays the same.',
    why: {
      'It drops to zero, so the two arrivals now line up perfectly': 'Flipping polarity changes the sign, not when the sound arrives.',
      'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic changes when the sound arrives.',
    },
  },
  {
    id: 'tb.two.2',
    page: 'twoMic',
    prompt: 'The 14 in drum is struck. Its sound reaches the 15 in drum’s mic 1 ms later than its own mic. With both mics mixed at equal level and the same polarity, where do the notches fall in the simplified model?',
    options: ['500 Hz, then 1.5 kHz, 2.5 kHz …', '1 kHz, then 2 kHz, 3 kHz, 4 kHz …', '250 Hz, then 750 Hz, 1.25 kHz …'],
    correct: '500 Hz, then 1.5 kHz, 2.5 kHz …',
    explain: 'The first cancellation is where the delay is half a period: f = 1 ÷ (2 × 0.001 s) = 500 Hz, then odd multiples. Inverted, the notches sit at 0, 1 kHz, 2 kHz … instead.',
    why: {
      '1 kHz, then 2 kHz, 3 kHz, 4 kHz …': 'That is the INVERTED set (whole multiples of 1 ÷ Δt). Same polarity cancels where the delay is half a period: 500 Hz.',
      '250 Hz, then 750 Hz, 1.25 kHz …': 'That needs a 2 ms delay. With 1 ms the first notch is at 1 ÷ (2 × 0.001 s) = 500 Hz.',
    },
  },
  {
    id: 'tb.two.3',
    page: 'twoMic',
    prompt: 'Is there a “correct” polarity for every timbale rig?',
    options: ['No — compare both states at matched level, in mono', 'Yes — the larger, lower drum’s mic is the inverted one', 'Yes — whichever state sounds louder at first'],
    correct: 'No — compare both states at matched level, in mono',
    explain: 'No fixed “correct” polarity exists for all timbale rigs. Move or re-aim a mic first, then compare both positions of the polarity switch as a check.',
    why: {
      'Yes — the larger, lower drum’s mic is the inverted one': 'There is no such rule; it depends on where the drums and the mics are.',
      'Yes — whichever state sounds louder at first': 'Louder almost always sounds better at first. Match levels before judging.',
    },
  },
  {
    id: 'tb.two.4',
    page: 'twoMic',
    prompt: 'With a close mic on each drum, the bell has become surprisingly loud. Why might that be?',
    options: ['Both mics hear the bell, and their signals add in the mix', 'The polarity switch makes the bell louder', 'A second mic doubles the level of both drums and the bell'],
    correct: 'Both mics hear the bell, and their signals add in the mix',
    explain: 'With a close mic on each drum, each mic still hears both drums and the accessories. Add mics one at a time, check the whole phrase in mono, and listen for the bell.',
    why: {
      'The polarity switch makes the bell louder': 'Polarity changes how arrivals add, but the cause is the bell reaching both mics.',
      'A second mic doubles the level of both drums and the bell': 'It picks up much of the same sound again, the bell included, but it does not simply double the level.',
    },
  },
  {
    id: 'k.prac.gain',
    page: 'practice',
    prompt: 'Typical strokes sit well below the overload light, but the strongest rimshot and the bell light it. What do you do?',
    options: ['Lower the input gain, or use a pad the manual allows, and re-check', 'Pull the channel fader well down until the loudest rimshots sound clean', 'Ask the player to play the rimshots softer during the show'],
    correct: 'Lower the input gain, or use a pad the manual allows, and re-check',
    explain: 'Set the gain and any pad for the strongest real rimshot and bell, checking the mic, the preamp and later stages for distortion.',
    why: {
      'Pull the channel fader well down until the loudest rimshots sound clean': 'The overload happens at the input, before the fader. A lower fader only makes the clipped sound quieter.',
      'Ask the player to play the rimshots softer during the show': 'Set gain for the strongest strokes the player intends to play.',
    },
  },
  {
    id: 'k.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a shell or overhead mic to a shared timbale mic?',
    options: ['A part or bell one mic cannot balance, and a mix that works in mono', 'Two extra channels give the mix engineer more options to work with later', 'The timbales need more level than one mic can give'],
    correct: 'A part or bell one mic cannot balance, and a mix that works in mono',
    explain: 'Add a channel only when it solves a real problem with coverage or control. Then check mono, the balance of the accessories, and feedback.',
    why: {
      'Two extra channels give the mix engineer more options to work with later': 'Every extra open mic picks up the same sounds again, plus more stage spill.',
      'The timbales need more level than one mic can give': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'k.mix.1',
    page: 'practice',
    prompt: 'A starting point says “beneath the drums, pointing out toward the rims”. What else do you check before using it live?',
    options: ['The stand legs and feet, and whether it suits a crowded stage', 'The brand of the timbales, so the angle matches them', 'Nothing more — that wording already places the mic exactly where it goes'],
    correct: 'The stand legs and feet, and whether it suits a crowded stage',
    explain: 'It is a studio idea to try, not a safe default for a crowded stage. Check clearance and stability before anything else.',
    why: {
      'The brand of the timbales, so the angle matches them': 'Brands do not set placement; clearance and the job do.',
      'Nothing more — that wording already places the mic exactly where it goes': 'It names a region and an aim, not a distance; clearance and listening finish the job.',
    },
  },
  {
    id: 'k.mix.2',
    page: 'practice',
    prompt: 'Your floor wedge sits about 110° off a hypercardioid’s front axis. What can you expect?',
    options: ['Strong rejection on paper; less in reality, often least in the lows', 'Silence from the wedge, because it sits in the null', 'More pickup than from straight behind, where it rejects the most'],
    correct: 'Strong rejection on paper; less in reality, often least in the lows',
    explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and often least at low frequencies.',
    why: {
      'Silence from the wedge, because it sits in the null': 'A null is infinitely deep only on paper. Real mics reject far less, and often least in the lows.',
      'More pickup than from straight behind, where it rejects the most': 'Straight behind, a hypercardioid has a rear lobe; its deepest rejection is off the rear axis.',
    },
  },
  {
    id: 'k.mix.3',
    page: 'practice',
    prompt: 'Two timbale mics sound thin together. Which change reduces the arrival-time difference itself?',
    options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the mics', 'Turning the later mic up until it matches the earlier one'],
    correct: 'Moving a mic so the two paths are closer to equal',
    explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth; neither removes the delay.',
    why: {
      'Flipping the polarity switch on one of the mics': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
      'Turning the later mic up until it matches the earlier one': 'Level changes the depth of the notches, not where they are or the delay behind them.',
    },
  },
];

/* The lesson's troubleshooting table (L33-L39). */
const symptoms: Symptom[] = [
  {
    id: 's.one',
    observation: 'One drum dominates',
    firstChecks: 'Shared aim and the player’s dynamics.',
    options: ['The shared mic’s aim and the player’s dynamics', 'Boost the quieter drum’s frequencies with EQ', 'Swap the drums so the quiet one is nearer the mic'],
    correct: 'The shared mic’s aim and the player’s dynamics',
    explain: 'Shift or aim the mic toward the quieter drum, or use a separate mic on each drum if necessary.',
    why: {
      'Boost the quieter drum’s frequencies with EQ': 'The drums share frequencies; move the mic first.',
      'Swap the drums so the quiet one is nearer the mic': 'The setup is the player’s. Move the mic.',
    },
  },
  {
    id: 's.cascara',
    observation: 'The heads drown out the cáscara',
    firstChecks: 'Is the mic aimed only at the top heads; where is the shell struck?',
    options: ['Where the shell is struck, and whether the mic faces only the heads', 'Turn the whole timbale channel up until the cáscara can be heard again', 'Ask the player to hit the shell much harder'],
    correct: 'Where the shell is struck, and whether the mic faces only the heads',
    explain: 'Try aiming the mic sideways toward the shell, or moving it nearer the shell, clear of every stick path. Then listen to what you lose from the heads.',
    why: {
      'Turn the whole timbale channel up until the cáscara can be heard again': 'Level lifts the heads too; the balance stays wrong.',
      'Ask the player to hit the shell much harder': 'How to play the part is the player’s choice. Move or aim the mic instead.',
    },
  },
  {
    id: 's.bell',
    observation: 'A bell or cymbal overwhelms the drums',
    firstChecks: 'Accessory placement, mic aim, other open channels.',
    options: ['The accessory’s position, the mic’s aim and the other open mics', 'Aim a null at the bell and expect it to disappear from the channel', 'Cut the high frequencies until the bell is gone'],
    correct: 'The accessory’s position, the mic’s aim and the other open mics',
    explain: 'Discuss the accessory’s position with the player, or re-aim the mic. Give the accessory its own mic only if the part needs it.',
    why: {
      'Aim a null at the bell and expect it to disappear from the channel': 'Real nulls are shallower than drawn and change with frequency; a nearby bell still spills.',
      'Cut the high frequencies until the bell is gone': 'A cut also dulls the drums; the bell shares their frequencies.',
    },
  },
  {
    id: 's.distort',
    observation: 'A sharp rimshot distorts',
    firstChecks: 'Mic rating, pad location, preamp gain, actual peak.',
    options: ['The mic’s rating, where the pad is, the gain and the loudest hit', 'Pull the channel fader well down until the rimshot sounds clean', 'Ask the player to leave the rimshots out'],
    correct: 'The mic’s rating, where the pad is, the gain and the loudest hit',
    explain: 'Reduce the input gain, use the mic’s own pad as its manual describes, or choose a mic that can take the level. Then recheck the strongest hits.',
    why: {
      'Pull the channel fader well down until the rimshot sounds clean': 'The fader comes after the distortion, so it only makes the distorted sound quieter.',
      'Ask the player to leave the rimshots out': 'The rimshots are part of the music. Set the gain for them.',
    },
  },
  {
    id: 's.mono',
    observation: 'The full setup becomes thin in mono',
    firstChecks: 'Overlapping timbale, shell, accessory and overhead channels.',
    options: ['Solo one channel, then add the rest one by one; move or aim mics first', 'Invert the second timbale channel and each overhead to be safe', 'Turn all the channels up together until it sounds full'],
    correct: 'Solo one channel, then add the rest one by one; move or aim mics first',
    explain: 'Solo one channel, then bring the others back one at a time. Move or aim a mic before you compare polarity.',
    why: {
      'Invert the second timbale channel and each overhead to be safe': 'There is no fixed correct polarity; compare each state at matched level.',
      'Turn all the channels up together until it sounds full': 'More level does not fix a cancellation.',
    },
  },
  {
    id: 's.struck',
    observation: 'A mic or cable is struck',
    firstChecks: 'The full head, shell and accessory stick paths.',
    options: ['Stop, mute, secure and move the rig; repeat the clearance check', 'Keep going carefully and fix the mount once the song has finished', 'Ask the player to play around the mic'],
    correct: 'Stop, mute, secure and move the rig; repeat the clearance check',
    explain: 'Clearance comes first: have the player stop before you move anything, and check clearance again after the player has played the whole passage at full strength.',
    why: {
      'Keep going carefully and fix the mount once the song has finished': 'Clearance comes first: have the player stop now, before you move any mic.',
      'Ask the player to play around the mic': 'Move it first: the player should not have to play around the mic.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'k.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic setup in the order you would do them.',
    steps: [
      { text: 'Ask the player: which surfaces and accessories the part uses, and where they strike', early: 'Start with the player and the part.' },
      { text: 'Choose a mic whose pattern, power, size, mount and peak level suit the job', early: 'Choose the mic once you know the part and the accessories.' },
      { text: 'Have the player stop; mount the mic; check clearance from every stick path', early: 'You need a chosen mic before you can mount it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if the mic needs it', early: 'Power comes after the mic is mounted and its cable connected — with the outputs muted first.' },
      { text: 'Set input gain on the strongest rimshot and bell, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare positions one change at a time, at matched levels', early: 'Compare only once the level is set safely — and at matched levels, so louder does not win.' },
      { text: 'Keep the simplest setup that works, with safe clearance', early: 'Decide last, after comparing.' },
    ],
    explain: 'This is a sensible order. Before you connect or disconnect a mic or switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain on the strongest real rimshot and bell.',
  },
];

const POWER_REASON: SetupReason = { id: 'r.power', label: 'This input gives the mic the power it needs (phantom, or none)', role: 'required', feedback: 'Say how the mic is powered: the condensers here need phantom; a dynamic needs none.' };
const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point for this kind of mic, for the surfaces the part uses', role: 'required', feedback: 'Say why it is a good place to begin, and which surfaces it favors.' };
const CLEAR_REASON: SetupReason = { id: 'r.clear', label: 'The mic, mount and cable stay out of every stick path', role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' };
const BRAND_REASON: SetupReason = { id: 'r.brand', label: 'It is the brand most engineers reach for on timbales', role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' };
const BASS_REASON: SetupReason = { id: 'r.bass', label: 'It will give the most bass of any position on the pair', role: 'wrong', feedback: 'More bass does not make a setup pass, and no position always gives the most bass.' };

const setupTasks: SetupTask[] = [
  {
    id: 'k.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Timbales with a bell, a studio session with other percussion, limited channels. The part uses heads, rimshots and a steady cáscara. Phantom power is available.',
    setups: [
      { id: 'a', label: 'One compact dynamic above and between the heads, aimed down', ok: true, power: 'none', feedback: 'A suggested starting point with the fewest channels; check how much cáscara and how much bell it picks up.' },
      { id: 'b', label: 'A compact dynamic right between the shells, on the audience side', ok: true, power: 'none', feedback: 'A starting idea that can favor the cáscara; check that the heads and rimshots stay usable.' },
      { id: 'c', label: 'A clip-on condenser on each drum’s far rim, with the player’s OK', ok: true, power: 'phantom', feedback: 'You get independent control of each drum. The mics need phantom power, which is available here. Check the bell in both mics.' },
      { id: 'd', label: 'A mic just above a rimshot target on the player’s side', ok: false, power: 'none', feedback: 'That is in the stick path: it will be struck.' },
      { id: 'e', label: 'A mic taped to the shell where the cáscara is played', ok: false, power: 'none', feedback: 'That is the shell-strike zone, and nothing is mounted to the instrument without the right hardware and permission.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.balance', label: 'It can balance heads, rimshots, cáscara and bell for this part', role: 'optional', feedback: 'A fair reason to state.' }, BRAND_REASON, BASS_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point for the surfaces used, clearance, and power that matches the mic.',
  },
  {
    id: 'k.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage with a floor wedge in front of the timbales; a crowded percussion area. The spare inputs have NO phantom power.',
    setups: [
      { id: 'a', label: 'A compact dynamic close to each drum, outside the stick path', ok: true, power: 'none', feedback: 'Close, directional pickup and separate control of each drum on a loud stage; dynamics need no phantom.' },
      { id: 'b', label: 'One compact dynamic above and between the heads, aimed down', ok: true, power: 'none', feedback: 'A suggested starting point; a dynamic needs no phantom.' },
      { id: 'c', label: 'A clip-on condenser on each rim', ok: false, power: 'phantom', feedback: 'It needs phantom power these inputs lack.' },
      { id: 'd', label: 'A small-condenser pair a meter above the drums', ok: false, power: 'phantom', feedback: 'Too far from the drums for a loud stage, and the pair needs phantom power.' },
      { id: 'e', label: 'Two dynamic mics beneath the drums among the stand legs', ok: false, power: 'none', feedback: 'A studio idea to try — not a safe default for a crowded stage.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Close, directional pickup helps against stage spill and feedback', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, BASS_REASON],
    explain: 'Two setups pass, both with close dynamic mics. What counts is the reasoning: a sensible starting point, clear of every stick, and mics that work without phantom power.',
  },
];

const predictions: HandLesson['predictions'] = {
  sound: { prompt: 'Before you step through: the stick pushes the head down. Where does the air in the shallow shell go?', options: ['Down and out of the open end', 'Up, back out through the head', 'Into the cowbell'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch the air.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from above the heads to between the shells. What changes?', options: ['More cáscara, less head', 'More head, less cáscara', 'Nothing — it is the same pair'], after: 'With the mic near the shells, the cáscara tends to get louder compared with the heads. Check it by ear, with the whole phrase.' },
  context: { prompt: 'This mic is aimed at the 15 in head, with a floor wedge in front. Where around the mic does it reject that wedge best?', options: ['Straight behind the mic', 'Toward its rear, off to one side', 'At the sides of the mic'], after: 'Now tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is a timbale?',
    options: ['A shallow, single-headed drum, played with sticks', 'A deep drum with a head stretched over each end', 'A pair of hand drums held between the player’s knees'],
    correct: 'A shallow, single-headed drum, played with sticks',
    explain: 'Timbales are a pair of shallow single-headed drums on a stand, played with sticks on the heads, rims and shells.',
    why: {
      'A deep drum with a head stretched over each end': 'Timbales are shallow and open at the bottom: one head each.',
      'A pair of hand drums held between the player’s knees': 'That describes bongos. Timbales sit on a stand and are played with sticks.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What is the cáscara?',
    options: ['A pattern played on the side of the shell', 'The head of the larger of the two drums', 'The metal bracket that holds the cowbell above the drums'],
    correct: 'A pattern played on the side of the shell',
    explain: 'Players strike the metal shells for cáscara patterns.',
    why: {
      'The head of the larger of the two drums': 'The cáscara is played on the shell, not the head.',
      'The metal bracket that holds the cowbell above the drums': 'That is the cowbell bracket. The cáscara is played on the shell.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'The stick strikes the brass shell. Which part rings?',
    options: ['The solid metal of the shell itself', 'The head, with the sound carried through the shell', 'Only the air inside the shallow shell'],
    correct: 'The solid metal of the shell itself',
    explain: 'The shell and rim are solid metal and ring on their own; the head is the membrane.',
    why: {
      'The head, with the sound carried through the shell': 'The shell rings on its own; the head is a different source.',
      'Only the air inside the shallow shell': 'The metal shell itself rings.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'The stick pushes the head down. Where is the air in the shell pushed?',
    options: ['Down and out of the open lower end', 'Up and back out through the head', 'Nowhere — the air stays still'],
    correct: 'Down and out of the open lower end',
    explain: 'The head moving down pushes the air in the shallow shell out of the open lower end.',
    why: {
      'Up and back out through the head': 'The head is moving down, into the shell: it pushes the air down.',
      'Nowhere — the air stays still': 'The moving head pushes the air in front of it.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'What must a timbale mic, its boom and cable stay out of?',
    options: ['Every stick path: heads, rims, shells and bell', 'The front of the pair, out of the audience’s view', 'Nothing, as long as the mic’s own stand is stable'],
    correct: 'Every stick path: heads, rims, shells and bell',
    explain: 'The space the sticks reach covers both heads and goes around the shells and accessories.',
    why: {
      'The front of the pair, out of the audience’s view': 'How it looks is not the question; the space the sticks reach is.',
      'Nothing, as long as the mic’s own stand is stable': 'Keep the stand stable, but what the mic must stay out of is the space the sticks reach.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: 'Your mic is rated to a very high maximum SPL. What does that tell you about standing by the timbales through a long soundcheck?',
    options: ['Nothing — that is the mic’s distortion limit, not a hearing limit', 'It is safe for a while, as long as the drums stay below the mic’s rating', 'It is safe as long as the mic is nearer the drums than you'],
    correct: 'Nothing — that is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where the person listens.',
    why: {
      'It is safe for a while, as long as the drums stay below the mic’s rating': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      'It is safe as long as the mic is nearer the drums than you': 'Where the mic sits says nothing about your ears. Measure where the person listens, and keep levels and time down.',
    },
  },
];

const IN = 25.4;
const zoneStart = (id: string) => TIMB_ZONES.find((z) => z.id === id)!.start;

export const M04C_LESSON: HandLesson = {
  id: 'M04c',
  labId: 'drums',
  title: 'Timbales',
  subtitle: 'Heads, rims and shells: one mic above, one per drum, or mics below',
  noun: { one: 'pair of timbales', many: 'timbales' },
  copy: handCopy(TIMB_WORDS),
  model: TIMB_MODEL,
  micTypeIds: ['hdDynCard', 'hdDynHyper', 'hdSdc', 'hdClip'],
  zones: TIMB_ZONES,
  setupPairs: [{ label: 'One clip-on per drum', A: { zone: 'tb.clip.large', typeId: 'hdClip', pattern: 'supercardioid' }, B: { zone: 'tb.clip.small', typeId: 'hdClip', pattern: 'supercardioid' } }],
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT THEY ARE', text: 'Timbales are a pair of shallow, single-headed drums on a stand, played with sticks. The two drums here are 14 in and 15 in across and 6½ in deep, with brass shells that are open at the bottom.', src: 'LP-257' },
    { title: 'WHERE YOU MEET THEM', text: 'You meet them in Latin and Afro-Cuban music and in other popular music, in the studio and on stage. They are often part of a percussion setup, with bells, blocks or a cymbal on the same stand.', src: 'LESSON' },
    { title: 'WHAT THEY DO IN THE MUSIC', text: 'They add drum tones and accents from the heads and rims, and the cáscara, a pattern played on the side of the metal shells. A mounted bell or block adds its own part. Ask which surfaces the part uses.', src: 'LP-257' },
    { title: 'THEIR SIZE', text: 'Common pairs run around 13 to 15 in across. This lab draws a 14 in and a 15 in drum, 6½ in deep, at a typical playing height.', src: 'LP-257' },
  ],
  sound: {
    stages: [
      { title: 'The stick strikes', text: 'The stick strikes the head — or the head and the rim together for a rimshot, or the shell’s side for the cáscara. That brief contact is where the ATTACK begins.' },
      { title: 'The head is pushed in', text: 'The head bows down into the drum, most at the center and not at all at the rim. This is its lowest vibration shape, with the movement drawn many times larger than it really is. Then the head springs back and rings.' },
      { title: 'The air is pushed down', text: 'The head pushes the air in the shallow shell down and out of the open lower end.' },
      { title: 'Sound leaves the drum', text: 'Sound leaves from the head — up and around — and from the open lower end. The metal shell and rim ring on their own when struck, so what a mic hears depends on where it is.' },
    ],
    attack: 'The start of the sound: the stick’s brief contact with the head, the rim or the shell. A mic tends to hear more of the surface it is near and facing — the heads from above, the cáscara near the shells.',
    body: 'The ringing that follows: the head and the air in the shallow shell, and the metal shell and rim when they are struck. A loud bell on the bracket rings into every mic too. These are tendencies, so check them by ear.',
    head: { diameterMm: 14 * IN, rods: D.lugs.mm, label: '14 in timbale head, seen from above', strikeSrc: 'LESSON' },
  },
  setting: {
    items: [
      { id: 'drums', label: 'the timbales', short: 'TIMBALES', note: 'The 14 in drum is on the player’s left and the 15 in drum is on the right. They share a stand, with a cowbell on the bracket here.', prov: { kind: 'sourced', src: 'LP-257', quote: '14″ & 15″ diameter, 6-1/2″ deep' }, tag: 'THE DRUMS', scene: 'all' },
      { id: 'player', label: 'the player, standing with sticks', short: 'PLAYER', note: 'The sticks reach above both heads, around the shells and to the bell; the player moves between instruments. Keep all your gear out of that space, and out of any place where it could drop onto the player.', prov: { kind: 'illustrative', reason: 'a standing player; no source gives the reach' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'kit', label: 'the drum kit', short: 'DRUM KIT', note: 'A loud neighbor; its cymbals in particular reach a timbale mic.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'bass', label: 'the bass amp', short: 'BASS AMP', note: 'Low-frequency spill into the timbale mics.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'perc', label: 'other percussion (congas, more bells)', short: 'PERCUSSION', note: 'Bells, blocks and cymbals may be louder than the timbale heads and spill into several mics. The player moves between these instruments.', prov: { kind: 'illustrative', reason: 'a typical percussion setup; no source gives positions' }, tag: 'SPILL', scene: 'all' },
      { id: 'vox', label: 'a vocal mic', short: 'VOCAL MIC', note: 'Another open mic that hears the timbales and the bell.', prov: { kind: 'illustrative', reason: 'a typical band layout; no source gives positions' }, tag: 'OPEN MIC', scene: 'all' },
      { id: 'wedge', label: 'the player’s floor wedge', short: 'WEDGE', note: 'In front of the player, facing them. It sits lower than a mic aimed at a head, and farther toward the audience.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'sidefill', label: 'a side fill', short: 'SIDE FILL', note: 'A loud monitor at the side of the stage.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'With a mono PA, or for listeners far off to one side, the timbales may need a shared or centered feed even when each drum has its own mic.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a quiet studio a shared mic above the pair hears the room and the accessories too — add a spot only for a real need.', prov: { kind: 'illustrative', reason: 'a generic room; no source gives its size' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: a floor wedge, the kit and cymbals, other percussion and the PA. Try compact directional mics, one on each drum, or a well-placed shared close mic, safely mounted. Keep any percussion overhead out of a wedge mix that does not need it.',
    studio: 'STUDIO: a shared mic above the pair at a safe distance, moved until the heads, rimshots and cáscara balance well — then a separate spot or overhead only where the bell or the shell part needs it.',
  },
  diagnostic,
  practice: {
    task: 'Choose a setup for one pair of timbales and one part, describe an alternative, and explain what would justify another channel. With real drums and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'drum', label: 'Drums (sizes, which side each is on, accessories)', kind: 'text' },
      { id: 'surfaces', label: 'Surfaces the part uses', kind: 'choice', choices: ['heads', 'heads and rims', 'heads, rims and cáscara', 'with a bell'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['compact dynamic', 'small condenser', 'clip-on condenser', 'other'] },
      { id: 'pattern', label: 'Pattern', kind: 'text' },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, from which head or edge', kind: 'text' },
      { id: 'aim', label: 'Aim', kind: 'text' },
      { id: 'notes', label: 'What you heard: heads, rims, cáscara, bell (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The heads’ height on the stand, the drums’ plan spacing and which side the smaller drum sits — drawing defaults.', dims: ['headH', 'spacing'] },
    { text: 'The rims and the number of lugs — drawing defaults, never stated.', dims: ['rimRise', 'rimT', 'lugs'] },
    { text: 'The bracket, and the cowbell’s size and position — drawing defaults.', dims: ['bellX', 'bellUp'] },
    { text: 'The sticks’ envelope — ILLUSTRATIVE, for the owner to approve.', dims: ['sticksUp'] },
    { text: 'No source gives a timbale mic distance: the “just above” and “beneath” bands are drawing defaults; the between-shell mic’s distance and aim were never published.', dims: [] },
    { text: 'The head material is not given by the source; a plain film is drawn.', dims: [] },
  ],
  live: {
    wedges: [
      { id: 'wedge', label: 'the player’s floor wedge, in front of the pair, facing them', short: 'WEDGE', p: { x: 1050, y: 0, z: 0 }, lift: 150, faces: { x: -1, y: 0, z: 0 }, note: 'Lower than a mic aimed at a head, and farther toward the audience. An off-axis null can help here.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
      { id: 'sidefill', label: 'a side fill at the side of the stage, facing across', short: 'SIDE FILL', p: { x: -250, y: 0, z: -1900 }, lift: 1100, faces: { x: 0, y: 0, z: 1 }, note: 'Off to the side of the mic: one null cannot face every monitor — distance, level and fewer open mics matter too.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
    ],
  },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. There is no set timbale mic distance, so the starting points here are regions to begin in. Keep the mic out of every stick path, then listen. Every pair, part and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: mic patterns and the two-mic comb filter as textbook shapes, and head motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  hand: {
    drum: SMALL,
    drums: { small: SMALL, large: LARGE },
    shellLook: 'brass',
    headLook: 'film',
    tool: 'stick',
    variantKey: 'BELL',
    figure: { view: 'side', badge: 'A pair of timbales — 14 and 15 in, 6½ in deep — on their stand, seen from the player’s right', label: 'Side view of a pair of timbales on a stand: shallow brass shells with chrome rims, the 15 in drum in front and the 14 in drum behind it, with a cowbell on a bracket above them.' },
    partsBadge: 'A pair of timbales · tap a part to name it',
    partsPrompt: 'Tap any part — or step through PART — to see what it is and what it does. Switch BELL to take the cowbell off. There is nothing to answer on this step.',
    partsNote: 'The sticks strike the heads, the rims and the brass shells; the bell above them rings too. The next page shows how the drums make their sound.',
    soundBadge: 'The order of events, not their speed · head motion drawn much larger than it really is · silent',
    faceLabel: 'the 14 in head',
    strikeWord: 'STICK',
    face: { kind: 'crown', lugs: D.lugs.mm },
    facePoints: [
      { id: 'c', label: 'CENTER', frac: 0, blurb: 'The exact center of the head.' },
      { id: 'h', label: 'HALFWAY', frac: 0.5, blurb: 'Halfway from the center to the rim.' },
      { id: 'e', label: 'NEAR THE RIM', frac: 0.9, blurb: 'Close to the rim, where a rimshot lands.' },
    ],
    openEnd: { default: true },
    strokes: {
      key: 'STICK ON',
      title: 'Head, rim and shell',
      intro: 'Switch STICK ON between the head, a rimshot and the shell. The bars show only how the head vibrates; the rim and the shell ring on their own.',
      badge: 'A simplified head · the stick drawn at a typical spot · bars = how strongly that spot drives each head shape',
      items: [
        { id: 'head', label: 'THE HEAD', short: 'HEAD', frac: 0.5, tool: 'stick', text: 'The stick on the head: the drum’s tone and attack.' },
        { id: 'rim', label: 'A RIMSHOT', short: 'RIMSHOT', frac: 0.95, tool: 'stick', text: 'The stick strikes the head and the rim together: a loud accent. The head is driven near its edge; the metal rim adds a ring this head picture does not cover.' },
        { id: 'shell', label: 'THE SHELL (CÁSCARA)', short: 'CÁSCARA', frac: null, tool: 'stick', text: 'The stick on the brass shell’s side: the metal shell rings on its own. The stick does not touch the head, so no head shapes are driven here.' },
      ],
      note: 'Each surface has its own sound. A mic above tends to hear more of the heads and rimshots, a mic near the shells tends to hear more of the cáscara, and a bell on the bracket rings into every mic. Ask the player which surfaces the whole part uses.',
    },
    soundReveal: 'The head moving down pushes the air in the shallow shell out of the open end — and the brass shell and rim ring on their own when the stick strikes them.',
    plan: {
      box: { u0: -2600, u1: 2300, v0: -2000, v1: 1600 },
      things: [
        { id: 'drums', kind: 'drums', u: 0, v: 0, scene: 'all' },
        { id: 'player', kind: 'player', u: -500, v: 0, scene: 'all' },
        { id: 'kit', kind: 'kit', u: -1550, v: -750, scene: 'all' },
        { id: 'bass', kind: 'amp', u: -1450, v: 900, face: 0, scene: 'all' },
        { id: 'perc', kind: 'perc', u: -420, v: 700, scene: 'all' },
        { id: 'vox', kind: 'micstand', u: 680, v: -680, scene: 'all' },
        { id: 'wedge', kind: 'wedge', u: 1050, v: 0, face: Math.PI, scene: 'stage' },
        { id: 'sidefill', kind: 'sidefill', u: -250, v: -1150, face: Math.PI / 2, scene: 'stage' },
        { id: 'audience', kind: 'audience', u: 1750, v: 0, scene: 'stage' },
        { id: 'room', kind: 'room', u: 0, v: 0, scene: 'studio' },
      ],
      cue: {
        wall: 'v1',
        hubAt: 1200,
        stations: [
          { of: 'player', at: { u: -500, v: -580 }, via: [{ u: -670, v: -580 }] },
          { of: 'kit', at: { u: -2315, v: -300 } },
          { of: 'vox', at: { u: 230, v: -1130 }, via: [{ u: 1000, v: -1130 }] },
        ],
      },
      badge: 'The band from above · a typical layout · the player at the left, the audience to the right',
      looking: 'Plan · the band from above · the player behind the timbales',
      prompt: 'Tap anything around the timbales — or step through ITEM — to see what it means for a timbale mic. There is nothing to answer yet.',
      intro: 'The timbales stand in front of the player, with loud neighbors around them and a bell on the timbales’ own stand. Most of what is near them is either the player’s stick space or a source of spill.',
      label: 'The band from above: the timbales in the middle with the player behind them, a drum kit and a bass amp behind the player, other percussion to the player’s right and a vocal mic in front.',
    },
    before: {
      ask: 'Which surfaces does the part use — heads, rims, the cáscara on the shells — and which mounted bells, blocks or cymbals? Have the player show the widest strokes and any movement between instruments, the quietest repeated cáscara and the strongest accents. Together with the player, check for rattles and secure any loose hardware.',
      asIs: 'The setup is the player’s: avoid changing it simply to fit a mic. Mount nothing to the instrument or the venue without the right hardware and permission, and nothing where it could drop onto the player.',
    },
    worked: { default: 'tb.shared' },
    clearWords: 'Clear of every stick stroke — over the heads, at the rims, around the shells and at the bell — and nothing where it could drop onto the player. Clearance comes first, before any suggested distance.',
    ideas: {
      hdDynCard: 'Ideas to try with this kind of mic: start with one mic above and between the heads. Compare higher and lower within the safe range, then aim it safely to the side, toward the shell where the cáscara is played.',
      hdDynHyper: 'Ideas to try with this kind of mic: right between the shells on the audience side for more cáscara — then check the heads and rimshots stay usable. Its narrow pattern helps against a loud bell only so far.',
      hdSdc: 'Ideas to try with this kind of mic: in the studio, above the pair at a safe distance for a broader view — listen for how much of the bell and the room comes with it.',
      hdClip: 'Ideas to try with this kind of mic: one on each drum’s far rim, out of the stick path, with the player’s OK. Check for stand or clamp noise, and listen for the bell in both mics.',
    },
    placeLearn: [
      'What you just did, in words. After our research, each blue zone is a region where we suggest you begin with your chosen mic. There is no set timbale distance, so the distances shown are rough guides. Begin with the mic out of every stick path, then listen. These are starting points, not rules.',
      'The starting points near the shells and above the heads differ because they favor different surfaces. A part played mostly on heads and rimshots may suit a mic above; a continuous cáscara may need a mic nearer the shells. Change one thing at a time and ask for the whole phrase again.',
      'Clearance comes first. Stop the player before moving a stand, clamp or cable; keep every mic and boom outside the widest head, rim, shell and accessory strokes, and put nothing where it could drop onto the player. Keep-clear areas appear as the mic gets close and show roughly where the mic must not go; if a move is stopped, they turn red and give the reason. Check again after the player has played the whole passage at full strength.',
      'A separate percussion overhead — one starting point is a pair about 91–107 cm (3–3½ ft) above the drums — can cover bells and the whole setup when the part needs it. Add each extra mic only for a clear need, and check the result in mono.',
    ],
    context: {
      pose: { p: { x: LARGE.c.x + LARGE.R + 60, y: HEAD_Y - 150, z: LARGE.c.z }, az: 0, el: -35 },
      looking: 'Side view · a mic just beyond the 15 in drum’s far rim, aimed back across the head',
      prompt: 'The wedge stays where the player needs it. Tilt the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still faces the head.',
      learn: [
        { title: 'HOW MUCH ROOM', text: 'Studio: a shared mic above the pair at a safe distance, moved until the heads, rimshots and cáscara balance well. Live: a compact directional mic on each drum, or a well-placed shared close mic.' },
        { title: 'HOW MANY MICS', text: 'Studio with a lot of percussion: get the timbale sound right on its own, then try shell or overhead mics. Live: start with the essential drum mics, and add a mic for the accessories only if needed.' },
        { title: 'WHAT THE PART NEEDS', text: 'Bells, blocks and cymbals may be louder than the heads and spill into several mics. With a mono PA, or for listeners far off to one side, the timbales may need a centered feed rather than drums panned hard left and right.' },
        { title: 'MOUNTING', text: 'Use only stable, properly rated stands and compatible clips. Secure the cables with strain relief, and leave nothing that could drop onto the player. Check everything again after a changeover.' },
      ],
      closing: 'No technique works the same way with every PA: feedback depends on the loudspeaker, microphone, room and gain. Place speakers and mics to suit each mic’s actual pattern, decide the monitor feeds with the system operator, and avoid uncontrolled feedback.',
    },
    pairs: [
      {
        id: 'spots',
        label: 'One clip-on per drum',
        blurb: 'Each mic hears its own drum first and the other drum a little later, and it hears the bell too. A stroke on the 14 in drum reaches mic B, on that drum, first. Mic A, on the 15 in drum, hears it later.',
        A: { typeId: 'hdClip', pattern: 'supercardioid', pose: zoneStart('tb.clip.large') },
        B: { typeId: 'hdClip', pattern: 'supercardioid', pose: zoneStart('tb.clip.small') },
        source: 'r.small',
      },
      {
        id: 'under',
        label: 'Two dynamic mics beneath',
        blurb: 'One under each drum, pointing out toward its rim: each hears its own head from below — and the other drum, later.',
        A: { typeId: 'hdDynCard', pattern: 'cardioid', pose: zoneStart('tb.under.large') },
        B: { typeId: 'hdDynCard', pattern: 'cardioid', pose: zoneStart('tb.under.small') },
        source: 'r.small',
      },
    ],
    pairLearn: [
      'With a pair of spots, each mic may hear both drums and the accessories at different times and levels. Begin with one mic at a realistic level, add the second, and check the complete phrase in mono — listen for thin drum tone, shifted attacks, or a bell that becomes surprisingly loud.',
      'Move or re-aim a mic first, then compare both settings of the polarity switch. Add any overhead, shell or accessory mics one at a time, and repeat the check each time. In stereo, make sure the stereo image suits the arrangement — a mono PA may need a centered feed.',
      'What you just saw: sound reaches two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Inverting one mic’s polarity makes the notches and peaks swap places, but it does not remove the delay. No single “correct” polarity suits every rig.',
    ],
    pairWarn: 'The notch POSITIONS follow from the arrival-time difference; their DEPTH depends on the two levels, which this model takes from distance alone (1/r) — that does not hold this close to a drumhead, so treat the depths as a rough guide only. Judge the pair by ear, in mono, at matched levels.',
  },
};
