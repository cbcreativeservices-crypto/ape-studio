/**
 * M12 TONBAK — the lesson as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Tonbak-Miking-Technique.txt; "L<n>" in
 * comments only), research in docs/labs/miking/tonbak/, corrections in
 * CORRECTIONS_LOG.md (TB-01 …). Owner ruling 2026-10-04: suggested starting
 * points, no sources, brands or badges on screen. FULLY SILENT.
 *
 * Every tonbak position is the lesson's own trial; there is no published
 * tonbak miking standard (the lesson says so). On screen they are simply
 * suggested starting points, with the honest note that every player and
 * drum differ.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import { OPPOSITE_SIDES_POLARITY, micRatingCheck } from '../../engine/model/sharedItems.ts';
import { TONBAK_MODEL, TONBAK_ZONES } from './geometry.ts';
import { T_R } from './model.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the tonbak',
    goal: 'Get to know the tonbak — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The tonbak has a single skin head on a goblet-shaped body that is open at the bottom. The player holds it across the lap and plays it with the fingers and hands. Deep strokes near the middle, bright strokes at the edge, and quiet finger work all belong to the player’s sound.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a stroke becomes sound, why the middle sounds deep and the edge bright, and where the sound leaves the drum.',
    credit: { scenarios: ['tb.snd.1', 'tb.snd.2', 'tb.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'A stroke makes the head vibrate in certain shapes, and where it lands decides which ones: near the middle, mostly the low, ring-shaped ones; at the edge, many higher ones too. Most of the sound leaves the head; some leaves the open lower end.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know how the player holds the tonbak, where the hands move, what a stage and a studio add — and what to do before you place any mic.',
    credit: { scenarios: ['tb.set.1', 'tb.set.2', 'tb.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The player’s posture, hands and movement come first: the mic fits around them, never the other way around. Ask the player to show you their strokes and the names they use, listen from the audience side, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the tonbak by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['tb.mic.1', 'tb.mic.2', 'tb.mic.3', 'tb.mic.4', 'tb.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Try what you have first. A small condenser suits detail, a dynamic suits a compact setup on stage, and an omni is worth comparing in a quiet room. A stand is the default: a clip made for a drum hoop may not suit a tonbak.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — measured from the head, from the audience side, clear of the hands — then move the mic and see what changes.',
    credit: { scenarios: ['tb.place.1', 'tb.place.2', 'tb.place.3', 'tb.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of the player, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Distance, viewpoint and angle are separate things to try, one at a time. If one hand or the edge takes over, move to a new viewpoint rather than only turning the mic. Keeping clear of the hands matters more than any distance number.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do.',
    credit: { scenarios: ['tb.ctx.1', 'tb.ctx.2', 'tb.ctx.studio', 'tb.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear sides and hears a little straight behind. Check the real pattern before you place a wedge. Start with one mic and only the monitor level the player needs.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'Add a second mic at the lower opening to support the head mic: see what polarity does and does not change, and judge the pair in mono.',
    credit: { scenarios: ['tb.two.1', 'tb.two.2', 'tb.two.3', 'tb.two.4'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The opening mic supports the head mic; it never replaces it. Flipping polarity turns the signal upside down; it does not remove a delay. Bring the second mic in quietly, in mono, and keep it only if the pair still sounds better when the player moves normally.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Move the mic before you reach for EQ. Change the target, viewpoint or distance first, and use a filter only when you know what it will remove.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second mic.',
    credit: { scenarios: ['tb.prac.order', 'tb.prac.gain', 'tb.prac.setup1', 'tb.prac.setup2', 'tb.prac.3', 'tb.mix.1', 'tb.mix.2', 'tb.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real tonbak and player.' },
    takeaway: 'To pass, keep safe clearance, keep the loudest strokes clean and the quiet gestures recognizable, give reasons for your comparison, and use a sensible number of mics. More than one setup can pass.',
  },
};

/* Lesson lines in comments only: tb.snd.* L14-L16 · tb.set.* L15-L16, L42 ·
 * tb.mic.* L23-L42 · tb.place.* L44-L58 · tb.ctx.* L67-L72 · tb.two.* L59-L66 ·
 * tb.prac.* / tb.mix.* L101-L111. */
const scenarios: MikingScenario[] = [
  {
    id: 'tb.snd.1',
    page: 'sound',
    prompt: 'A stroke lands in the middle of the head. Which of the head’s vibration shapes can it set moving?',
    options: ['Mostly the ring-shaped ones; the rest stand still there', 'All of them equally, since the whole head moves when it is struck', 'Only the shapes with a still line running across the middle'],
    correct: 'Mostly the ring-shaped ones; the rest stand still there',
    explain: 'A stroke drives each shape only as much as that shape moves where the stroke lands. Shapes with a still line across the head do not move at the middle, so a middle stroke drives mainly the ring-shaped, lower ones — the deep sound.',
    why: {
      'All of them equally, since the whole head moves when it is struck': 'The hand touches one area. It drives each shape only as much as that shape moves in that area; a shape with a still line there is not driven at all.',
      'Only the shapes with a still line running across the middle': 'The reverse: a still line through the middle means the head does not move there in that shape.',
    },
  },
  {
    id: 'tb.snd.2',
    page: 'sound',
    prompt: 'Why does a stroke at the edge sound brighter than one near the middle?',
    options: ['It reaches many higher shapes that a middle stroke barely drives', 'The edge of the head is made of a thinner skin than the middle is', 'The wooden bowl rings louder when the hand lands near its rim'],
    correct: 'It reaches many higher shapes that a middle stroke barely drives',
    explain: 'Near the edge, many of the higher vibration shapes move, so an edge stroke sets more of them going — a brighter sound. A stroke near the middle drives mostly the low, ring-shaped ones.',
    why: {
      'The edge of the head is made of a thinner skin than the middle is': 'The skin is one piece. What changes is which vibration shapes the stroke can reach.',
      'The wooden bowl rings louder when the hand lands near its rim': 'The body shapes the resonance, but the brightness comes from the higher shapes of the head that the edge stroke drives.',
    },
  },
  {
    id: 'tb.snd.3',
    page: 'sound',
    prompt: 'When you mic a tonbak, what is its open lower end?',
    options: ['Another place sound and air leave — a possible second mic spot', 'A second drumhead that gives the drum all of its bass', 'A vent that a mic should be pushed into to get closer'],
    correct: 'Another place sound and air leave — a possible second mic spot',
    explain: 'The head radiates most of the sound; some also leaves the open lower end. A mic outside the opening can support the head mic. But the opening is not a second head and not a sure source of bass, and nothing goes inside it.',
    why: {
      'A second drumhead that gives the drum all of its bass': 'There is no skin there: it is an opening. Some resonance leaves it, but not all of the bass.',
      'A vent that a mic should be pushed into to get closer': 'Begin outside the instrument: no mic goes in the opening or rests against the shell.',
    },
  },
  {
    id: 'tb.set.1',
    page: 'setting',
    prompt: 'The player settles in with the drum across the lap and the drumhead to the right. The mic would be easier to place if the drum were turned. What do you do?',
    options: ['Leave the drum where the player holds it; fit the mic around them', 'Ask the player to turn the drum so its head faces the mic stand squarely', 'Clamp the drum to a stand so that it cannot move while playing'],
    correct: 'Leave the drum where the player holds it; fit the mic around them',
    explain: 'Note the head’s orientation, the hands’ paths and the normal movement — and do not move the drum just to suit a microphone.',
    why: {
      'Ask the player to turn the drum so its head faces the mic stand squarely': 'The posture is part of the playing. The mic fits around the player, not the other way around.',
      'Clamp the drum to a stand so that it cannot move while playing': 'Do not clamp a delicate rim, skin or decorated shell; the drum moves with the player.',
    },
  },
  micRatingCheck({ id: 'tb.set.2', page: 'setting', mic: 'small condenser', loudest: 'the loudest stroke' }),
  {
    id: 'tb.set.3',
    page: 'setting',
    prompt: 'Before any mic goes up, what do you ask the player to play?',
    options: ['Their deep, edge and quiet strokes, rolls, and a real passage', 'The loudest stroke only, to find the highest level the mic will see', 'A steady pulse on the middle of the head, to set an even tone'],
    correct: 'Their deep, edge and quiet strokes, rolls, and a real passage',
    explain: 'Listen to every kind of stroke, alone and in a normal passage, and learn the player’s own names for them. Hear the strokes at a normal level and at their strongest, from a comfortable audience position. Then write down what must stay audible.',
    why: {
      'The loudest stroke only, to find the highest level the mic will see': 'The loudest stroke matters for gain, but the quiet finger work and the edge strokes must survive too.',
      'A steady pulse on the middle of the head, to set an even tone': 'One stroke shows only a small part of what the drum can do. The player’s full range of strokes decides the placement.',
    },
  },
  {
    id: 'tb.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic close to the edge of the head tends to hear more of what?',
    options: ['The bright edge strokes and the finger work', 'The deep middle strokes, since the edge moves the most', 'The open lower end, through the wood of the bowl'],
    correct: 'The bright edge strokes and the finger work',
    explain: 'The edge strokes and much of the finger work land near the rim, and they drive the brighter shapes — a mic close to the edge tends to hear more of them. This is only a tendency: drums and players vary.',
    why: {
      'The deep middle strokes, since the edge moves the most': 'The deep strokes are near the middle; near the edge the head is held fast by the rim, and the bright shapes dominate.',
      'The open lower end, through the wood of the bowl': 'The opening is at the far end of the drum; a mic near the edge hears the head.',
    },
  },
  {
    id: 'tb.mic.1',
    page: 'microphone',
    prompt: 'You have only a dynamic and a small condenser. What do you do?',
    options: ['Try them as they are and compare at matched loudness', 'Buy a special tonbak mic before the session can start', 'Use the condenser only, because condensers suit drums'],
    correct: 'Try them as they are and compare at matched loudness',
    explain: 'Use what you have before you decide to buy anything. Compare the two on this player’s drum, at the same useful level — the louder one should not win just for being louder.',
    why: {
      'Buy a special tonbak mic before the session can start': 'No special mic is required for a tonbak. Compare the mics you have by ear.',
      'Use the condenser only, because condensers suit drums': 'A dynamic is a workable choice too — compact on stage, with a different character. Compare them.',
    },
  },
  {
    id: 'tb.mic.2',
    page: 'microphone',
    prompt: 'A clip that fits a drum’s metal hoop would hold the mic close. Should you clip it to the tonbak?',
    options: ['Only if it is made for a tonbak and the player agrees', 'Yes, as long as the clip is padded where it grips', 'Yes, on the rim, since that will not hurt the head'],
    correct: 'Only if it is made for a tonbak and the player agrees',
    explain: 'A clamp for a tension hoop may not fit a tonbak, and a rim, skin or decorated shell can be damaged. A stand is the default; a mount on the instrument needs the player’s approval and the maker’s instructions.',
    why: {
      'Yes, as long as the clip is padded where it grips': 'Padding does not make a hoop clamp suitable: the tonbak has no hoop, and its rim and skin are delicate.',
      'Yes, on the rim, since that will not hurt the head': 'The rim and skin are what the player plays — and they can be damaged. Use a stand.',
    },
  },
  {
    id: 'tb.mic.3',
    page: 'microphone',
    prompt: 'With the mic close in, the sound gets thicker. Is that always proximity effect?',
    options: ['Not necessarily — the target, the body and the room matter too', 'Yes, extra bass up close can only be the mic’s proximity effect', 'Yes, unless the mic you are using happens to be a condenser'],
    correct: 'Not necessarily — the target, the body and the room matter too',
    explain: 'A directional mic can make the lows louder close to a source, but it depends on the mic and the source; a pressure omni has little or none. A different target or the room can also thicken the sound.',
    why: {
      'Yes, extra bass up close can only be the mic’s proximity effect': 'Other parts of the drum and the room can change the bass too; and a pressure omni has little or no proximity effect.',
      'Yes, unless the mic you are using happens to be a condenser': 'Proximity effect comes with directional (pressure-gradient) patterns, whether or not the mic is a condenser.',
    },
  },
  {
    id: 'tb.mic.4',
    page: 'microphone',
    prompt: 'On stage, does a small condenser cause more feedback just because it is more sensitive?',
    options: ['Not by itself — compare two mics at the same PA level', 'Yes, its higher output reaches the PA and the wedges first', 'Only if you place it closer than you would a dynamic'],
    correct: 'Not by itself — compare two mics at the same PA level',
    explain: 'When both mics are equally loud in the speakers, the pattern, the placement and the monitors decide feedback. You simply set the gain lower for the more sensitive mic.',
    why: {
      'Yes, its higher output reaches the PA and the wedges first': 'You set the gain to bring both mics to the same level, so the extra output is turned down at the mixer.',
      'Only if you place it closer than you would a dynamic': 'Moving closer to the source usually helps gain before feedback. Pattern and monitors matter more.',
    },
  },
  {
    id: 'tb.place.1',
    page: 'placement',
    prompt: 'A starting point says “25–40 cm, 30–45° off the head’s center line”. What is the angle measured from?',
    options: ['The head’s own center line, not the floor', 'The floor, as on a level stand', 'The player’s shoulders, toward the audience'],
    correct: 'The head’s own center line, not the floor',
    explain: 'Angles here are from the line straight out of the head (its normal). The drum’s angle in the lap varies, so the same angle from the floor would put the mic somewhere else.',
    why: {
      'The floor, as on a level stand': 'The drum’s angle in the lap varies; an angle from the floor would not match the drum. It is measured from the head’s center line.',
      'The player’s shoulders, toward the audience': 'The reference is the head, not the player’s body — the drum’s angle in the lap can change.',
    },
  },
  {
    id: 'tb.place.2',
    page: 'placement',
    prompt: 'One hand dominates the sound from your first position. What is the first thing to try?',
    options: ['Move the mic to a new viewpoint instead of only turning it', 'Turn the mic away from that hand, staying in the same spot', 'Ask the player to play that hand a little more softly'],
    correct: 'Move the mic to a new viewpoint instead of only turning it',
    explain: 'If one hand or the edge dominates, move the capsule to a different viewpoint rather than simply turning it — and keep the distance and target as separate changes.',
    why: {
      'Turn the mic away from that hand, staying in the same spot': 'Turning in place changes the balance only a little; a new viewpoint changes what the mic sees.',
      'Ask the player to play that hand a little more softly': 'The player’s balance is the goal; the mic adapts to it.',
    },
  },
  {
    id: 'tb.place.3',
    page: 'placement',
    prompt: 'Closer pickup (10–20 cm) sounds tighter, but quiet strokes disappear. What do you check first?',
    options: ['The target and how consistently the player is playing', 'The EQ: add top end until the quiet strokes return', 'The level: turn the channel up for the quiet passages'],
    correct: 'The target and how consistently the player is playing',
    explain: 'If quieter strokes vanish, first check the target and the performance. If the sound turns thick, compare a greater distance or another mic before a large bass cut.',
    why: {
      'The EQ: add top end until the quiet strokes return': 'Placement first: EQ cannot bring back strokes the mic is not hearing well.',
      'The level: turn the channel up for the quiet passages': 'More level raises everything; the balance between strokes is a placement question.',
    },
  },
  {
    id: 'tb.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · When you move your mic stand closer, what must it stay clear of?',
    options: ['The hands’ full path, the player’s legs and their movement', 'The open lower end, so the drum can breathe freely as it rings', 'The floor under the drum, so the stand cannot tip'],
    correct: 'The hands’ full path, the player’s legs and their movement',
    explain: 'Staying clear of the hands, even in vigorous passages, matters more than any distance number. The stand must also stay clear of the legs and the player’s normal movement.',
    why: {
      'The open lower end, so the drum can breathe freely as it rings': 'Keeping the opening clear matters, but the hands and the player’s movement come first.',
      'The floor under the drum, so the stand cannot tip': 'A steady stand matters, but the space to protect is the player’s.',
    },
  },
  {
    id: 'tb.ctx.1',
    page: 'context',
    prompt: 'Live, what is a sensible way to start miking a tonbak?',
    options: ['One directional mic and only the monitor level the player needs', 'Two mics from the start, so there is a spare sound ready for the mix', 'An omni near the head, for the most natural stage sound'],
    correct: 'One directional mic and only the monitor level the player needs',
    explain: 'Begin with one workable directional mic. A second mic also picks up more spill and more of the monitors, so it must improve the sound enough to be worth it.',
    why: {
      'Two mics from the start, so there is a spare sound ready for the mix': 'Each open mic adds spill and lowers the feedback margin. Start with one.',
      'An omni near the head, for the most natural stage sound': 'An omni rejects nothing — on a stage with monitors it is rarely the first choice.',
    },
  },
  {
    id: 'tb.ctx.2',
    page: 'context',
    prompt: 'Your stage mic is a supercardioid. Where does it reject the wedge the most?',
    options: ['Toward its rear sides, near 126°', 'Straight behind it, at 180°', 'Off to one side of it, at 90°'],
    correct: 'Toward its rear sides, near 126°',
    explain: 'On the ideal pattern the nulls sit about 126° off the front. Straight behind, it still hears a little through a small rear lobe; at the side it hears more. Check the real pattern of the mic in use before placing the wedge.',
    why: {
      'Straight behind it, at 180°': 'It has a small rear lobe there, so it still hears a little (about 11 dB down). The nulls are toward the rear sides.',
      'Off to one side of it, at 90°': 'At the side it hears even more (about 9 dB down on the ideal pattern) than straight behind.',
    },
  },
  {
    id: 'tb.ctx.studio',
    page: 'context',
    prompt: 'Solo tonbak in a good, quiet studio. What could justify a mic farther back (60–100 cm)?',
    options: ['The room adds something the music wants', 'A farther mic picks up more bass than a close one', 'It removes the need for the player to play evenly'],
    correct: 'The room adds something the music wants',
    explain: 'A mic farther back also takes in the room, which can suit a solo when the room sounds good. Compare at matched loudness, and change the pattern and the distance one at a time.',
    why: {
      'A farther mic picks up more bass than a close one': 'Farther back a directional mic usually hears LESS low end. The reason to go back is the room.',
      'It removes the need for the player to play evenly': 'The player’s dynamics are part of the music; no mic position changes that.',
    },
  },
  {
    id: 'tb.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where does most of the tonbak’s sound leave the drum?',
    options: ['The head, with some from the open lower end', 'The open lower end, with a little from the head', 'The wooden bowl, which rings out around the head'],
    correct: 'The head, with some from the open lower end',
    explain: 'The head radiates most of the sound; the opening adds some resonance — which is why the main mic looks at the head.',
    why: {
      'The open lower end, with a little from the head': 'The other way around: the head is the main source; the opening is a support.',
      'The wooden bowl, which rings out around the head': 'The body shapes the resonance; the head is what moves the most air.',
    },
  },
  {
    id: 'tb.two.1',
    page: 'twoMic',
    prompt: 'You flip the opening mic’s polarity. What happens to the arrival-time difference?',
    options: ['Nothing: polarity flips the sign; the delay stays', 'It drops to zero, so the two arrivals line up exactly', 'The delay is cut in half: the flipped copy cancels half of it'],
    correct: 'Nothing: polarity flips the sign; the delay stays',
    explain: 'Inverting a channel changes its sign; it does not remove a difference in arrival time. Only moving a mic, or delaying its channel, changes the delay.',
    why: {
      'It drops to zero, so the two arrivals line up exactly': 'The mics are still at the same distances: the delay is unchanged.',
      'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic, or delaying its channel, changes the delay.',
    },
  },
  {
    id: 'tb.two.2',
    page: 'twoMic',
    prompt: 'How do you bring in the opening mic?',
    options: ['Hear each alone, then add it quietly in mono while the player plays', 'Set both to the same level, so that neither of them dominates', 'Invert it and leave it: a second mic on a drum must be flipped'],
    correct: 'Hear each alone, then add it quietly in mono while the player plays',
    explain: `Identify what each mic contributes alone, then introduce the support channel gradually in mono while the player alternates deep, edge and roll strokes. ${OPPOSITE_SIDES_POLARITY}`,
    why: {
      'Set both to the same level, so that neither of them dominates': 'Equal levels are not a goal; the opening mic only supports the head mic, so it is usually set lower.',
      'Invert it and leave it: a second mic on a drum must be flipped': 'Flipping it is a common first thing to try, never a rule: compare both states by ear, in mono.',
    },
  },
  {
    id: 'tb.two.3',
    page: 'twoMic',
    prompt: 'Does the 3:1 guideline make a head-and-opening pair sum correctly?',
    options: ['No — it is about spill between sources; judge this pair by ear', 'Yes, once the opening mic sits three times farther from the drum', 'Yes, as long as both mics share the same pattern'],
    correct: 'No — it is about spill between sources; judge this pair by ear',
    explain: 'The 3:1 guideline says to keep two mics at least three times as far apart as each one is from its own source. It limits spill between mics on DIFFERENT sources. A tonbak pair hears one instrument on purpose: judge the actual combination.',
    why: {
      'Yes, once the opening mic sits three times farther from the drum': '3:1 is about spill between separate sources; it guarantees nothing for two views of one drum.',
      'Yes, as long as both mics share the same pattern': 'Matching patterns does not line up arrival times. Judge the pair in mono.',
    },
  },
  {
    id: 'tb.two.4',
    page: 'twoMic',
    prompt: 'The pair sounds better — until the player moves normally. What then?',
    options: ['Lower the support mic or remove it: the benefit is too fragile', 'Ask the player to keep still for the rest of the session, if they can', 'Time-align the two by lining up the peaks of one stroke'],
    correct: 'Lower the support mic or remove it: the benefit is too fragile',
    explain: 'If the pair only sounds good while the player sits unusually still, use less of the second mic or none. Change the delay only to fix a timing problem that you have measured and understood.',
    why: {
      'Ask the player to keep still for the rest of the session, if they can': 'A setup that needs the player to freeze is not practical.',
      'Time-align the two by lining up the peaks of one stroke': 'Aligning one stroke’s peaks does not correct the whole instrument; keep delay for a measured timing problem.',
    },
  },
  {
    id: 'tb.prac.gain',
    page: 'practice',
    prompt: 'Normal strokes sit well below the overload light, but the strongest passage lights it. What do you do?',
    options: ['Lower the input gain, or use a pad the manual allows, then re-check', 'Pull the channel fader down until the loud strokes sound clean', 'Ask the player to keep the loudest passage a little softer'],
    correct: 'Lower the input gain, or use a pad the manual allows, then re-check',
    explain: 'Set the gain while the player plays the strongest passage they plan to use, and leave some room for variation. A lower fader does not undo clipping at the input.',
    why: {
      'Pull the channel fader down until the loud strokes sound clean': 'The overload is at the input, before the fader; a lower fader only makes it quieter.',
      'Ask the player to keep the loudest passage a little softer': 'Set the gain for what the player intends to play.',
    },
  },
  {
    id: 'tb.prac.3',
    page: 'practice',
    prompt: 'What would justify a second mic on the tonbak?',
    options: ['It adds something useful, even in mono or when the player moves', 'It gives the mix engineer one more channel to choose from later', 'The tonbak needs more level than one mic can give'],
    correct: 'It adds something useful, even in mono or when the player moves',
    explain: 'A small source like one drum does not automatically benefit from two mics. Keep the simpler setup unless the second channel adds a useful perspective that holds up.',
    why: {
      'It gives the mix engineer one more channel to choose from later': 'More channels also add spill and interactions; the second mic must improve the sound.',
      'The tonbak needs more level than one mic can give': 'Level comes from gain, not from another mic.',
    },
  },
  {
    id: 'tb.mix.1',
    page: 'practice',
    prompt: 'A starting point says “10–20 cm”. Before you place the mic, what else do you need?',
    options: ['The head area it aims at, and the hands’ clearance', 'The drum maker’s name, so the number fits the drum', 'Nothing more: that number already places the mic'],
    correct: 'The head area it aims at, and the hands’ clearance',
    explain: 'A distance means nothing without its target, and hand clearance takes priority over every number.',
    why: {
      'The drum maker’s name, so the number fits the drum': 'The reference is the head area you aim at; a maker’s name changes nothing.',
      'Nothing more: that number already places the mic': 'Without a target and a clearance check the number places nothing.',
    },
  },
  {
    id: 'tb.mix.2',
    page: 'practice',
    prompt: 'Live, your wedge sits about 120° off a supercardioid’s front. What can you expect?',
    options: ['Strong rejection on paper; less in reality, often least in the lows', 'Silence from the wedge, because it sits right in the null', 'More pickup than straight behind, where it rejects most'],
    correct: 'Strong rejection on paper; less in reality, often least in the lows',
    explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
    why: {
      'Silence from the wedge, because it sits right in the null': 'Real nulls are shallower than drawn, and often shallowest in the lows.',
      'More pickup than straight behind, where it rejects most': 'Straight behind, a supercardioid has a small rear lobe; it rejects most toward the rear sides.',
    },
  },
  {
    id: 'tb.mix.3',
    page: 'practice',
    prompt: 'The head and opening mics sound hollow together. Which change can reduce the arrival-time difference?',
    options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on the opening mic', 'Turning the opening mic up until it matches the head mic'],
    correct: 'Moving a mic so the two paths are closer to equal',
    explain: 'Only the lengths of the two paths set the delay. Polarity swaps the notches and peaks; level changes their depth.',
    why: {
      'Flipping the polarity switch on the opening mic': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
      'Turning the opening mic up until it matches the head mic': 'Level changes the depth of the notches, not the delay.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 's.edge',
    observation: 'Too much hard edge or finger contact',
    firstChecks: 'Change the target or viewpoint; compare a greater distance.',
    options: ['Change the target or viewpoint, then try a greater distance', 'Cut the top end with EQ until the contact sound softens', 'Ask the player to use softer strokes on the edge of the head'],
    correct: 'Change the target or viewpoint, then try a greater distance',
    explain: 'Keep the change only if the deep strokes and the quiet details still come through.',
    why: {
      'Cut the top end with EQ until the contact sound softens': 'Placement first; EQ also dulls the quiet details you want to keep.',
      'Ask the player to use softer strokes on the edge of the head': 'The player’s sound is the goal: move the mic.',
    },
  },
  {
    id: 's.weak',
    observation: 'Weak deep stroke',
    firstChecks: 'Compare target and distance; hear the unamplified drum again.',
    options: ['Compare targets and distances; hear the drum unamplified again', 'Boost the lows on the channel until the deep stroke returns', 'Move the mic straight into the open lower end of the drum'],
    correct: 'Compare targets and distances; hear the drum unamplified again',
    explain: 'Before changing anything, tell the drum’s own balance apart from the color that the mic or the room adds.',
    why: {
      'Boost the lows on the channel until the deep stroke returns': 'First find out whether the drum itself is weak there; EQ can thicken everything else.',
      'Move the mic straight into the open lower end of the drum': 'Nothing goes inside the drum; a mic at the opening is optional and always stays outside.',
    },
  },
  {
    id: 's.thick',
    observation: 'Too much resonance or thickness',
    firstChecks: 'Move the mic; compare less of the opening mic.',
    options: ['Move the mic, and try less of the opening mic', 'Add a large bass cut before trying other changes', 'Damp the head with tape so it rings less'],
    correct: 'Move the mic, and try less of the opening mic',
    explain: 'Do not take away the full sound the player wants from the drum. The head belongs to the player, so leave any changes to them.',
    why: {
      'Add a large bass cut before trying other changes': 'A big cut can remove the deep stroke the player wants. Move first.',
      'Damp the head with tape so it rings less': 'The drum belongs to the player: never alter it to suit a mic.',
    },
  },
  {
    id: 's.rolls',
    observation: 'Quiet rolls disappear',
    firstChecks: 'Revisit position and spill before adding processing.',
    options: ['Position and spill first, before any processing', 'A compressor, to lift the quiet rolls automatically', 'A gate, so that only the rolls come through clean'],
    correct: 'Position and spill first, before any processing',
    explain: 'Keep the change only if you and the player agree that the quiet rolls can be heard clearly.',
    why: {
      'A compressor, to lift the quiet rolls automatically': 'Compression can hide the dynamics; first place the mic so that it hears the rolls.',
      'A gate, so that only the rolls come through clean': 'A gate can cut quiet strokes off entirely — the opposite of what you want.',
    },
  },
  {
    id: 's.hollow',
    observation: 'The two mics sound hollow together',
    firstChecks: 'Test the support level, polarity and position, in mono, with several strokes and normal movement.',
    options: ['Opening mic level, polarity and position — in mono, with movement', 'Turn both channels up until the combined sound fills out', 'Invert the opening mic and keep it that way from now on'],
    correct: 'Opening mic level, polarity and position — in mono, with movement',
    explain: 'Listen in mono while the player plays several kinds of stroke and moves normally. Keep the second mic only if it adds body and still leaves enough margin before feedback.',
    why: {
      'Turn both channels up until the combined sound fills out': 'More level does not fix a cancellation.',
      'Invert the opening mic and keep it that way from now on': 'Neither polarity setting is always correct; compare both.',
    },
  },
  {
    id: 's.ring',
    observation: 'Live ringing or too much spill',
    firstChecks: 'Lower the relevant send, then revisit the mic and monitor geometry.',
    options: ['Lower the send, then rethink the mic and monitor placement', 'Keep the level and let the ring settle on its own', 'Turn the wedge up so the player can hear through the ringing'],
    correct: 'Lower the send, then rethink the mic and monitor placement',
    explain: 'Reduce the send or output promptly, then correct the placement or the system balance. Never let feedback keep ringing.',
    why: {
      'Keep the level and let the ring settle on its own': 'Ringing grows; reduce the send at once.',
      'Turn the wedge up so the player can hear through the ringing': 'Louder monitors feed the ringing and make the feedback worse.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'tb.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic tonbak setup in the order you would do them.',
    steps: [
      { text: 'Note the drum, the player’s posture and role, and agree on a repeatable passage', early: 'Start with the player and the drum.' },
      { text: 'Choose a mic and a stand that suit the drum and the room', early: 'Choose once you know the drum, the posture and the role.' },
      { text: 'Place the mic about 25–40 cm from the head, on the audience side; check the hands’ full paths', early: 'You need a chosen mic before you place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if needed', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set gain on the strongest passage, with room for variation', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare two targets, then two distances — one change at a time', early: 'Compare once the level is safe, at matched loudness.' },
      { text: 'Ask the player which position keeps their sound; log it', early: 'Decide last, with the player.' },
    ],
    explain: 'A sensible order. Mute the outputs and lower the monitoring before you switch phantom power on or off; set the gain on the strongest passage the player plans to play; compare at matched levels; decide with the player.',
  },
];

const POWER_REASON: SetupReason = { id: 'r.power', label: 'The channel gives the mic the power it needs (phantom, or none)', role: 'required', feedback: 'Say how the mic is powered: the condensers here need phantom; a dynamic needs none.' };
const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point, measured from the head', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
const CLEAR_REASON: SetupReason = { id: 'r.clear', label: 'Mic, stand and cable stay clear of the hands, legs and movement', role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' };
const BRAND_REASON: SetupReason = { id: 'r.brand', label: 'It is the brand most engineers use on hand drums', role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' };
const BASS_REASON: SetupReason = { id: 'r.bass', label: 'It will give the most bass of any position', role: 'wrong', feedback: 'Bass emphasis is not a good reason — the player’s balance is.' };

const setupTasks: SetupTask[] = [
  {
    id: 'tb.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Solo tonbak in a good, quiet studio; the player wants the quiet finger work to carry. One channel; phantom power is available.',
    setups: [
      { id: 'a', label: 'Small condenser, cardioid, about 25–40 cm from the head, on the audience side, angled at the head', ok: true, power: 'phantom', feedback: 'A balanced starting point that hears the whole vocabulary; it has the phantom it needs.' },
      { id: 'b', label: 'Small condenser with an omni capsule, about 60–100 cm away, for the room', ok: true, power: 'phantom', feedback: 'In a good, quiet room this is a fair comparison. Check that the quiet strokes still come through.' },
      { id: 'c', label: 'Dynamic, cardioid, about 25–40 cm from the head, on the audience side', ok: true, power: 'none', feedback: 'A workable choice; compare its detail on the quiet strokes.' },
      { id: 'd', label: 'Mic pushed inside the lower opening for a fuller sound', ok: false, power: 'phantom', feedback: 'Nothing goes inside the drum; a mic at the opening is optional and always stays outside.' },
      { id: 'e', label: 'A drum hoop clip clamped to the tonbak’s rim', ok: false, power: 'phantom', feedback: 'A hoop clamp may not fit and can damage the rim or skin. Use a stand.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.room', label: 'In a quiet room, the room can add something useful', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON, BASS_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a sensible starting point measured from the head, clearance, and power that matches the mic.',
  },
  {
    id: 'tb.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage with monitors; the tonbak must carry over a band. The only spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Dynamic, cardioid, about 10–20 cm, beside the hands’ path, aimed at the head', ok: true, power: 'none', feedback: 'Closer and directional for a loud stage; a dynamic needs no phantom.' },
      { id: 'b', label: 'Dynamic, supercardioid, about 25–40 cm from the head, on the audience side, wedge at its rear sides', ok: true, power: 'none', feedback: 'Directional, its rejection aimed at the wedge; no phantom needed.' },
      { id: 'c', label: 'Small condenser, cardioid, about 25–40 cm from the head, on the audience side', ok: false, power: 'phantom', feedback: 'A fair position — but this input has no phantom power.' },
      { id: 'd', label: 'Omni about 1 m away, to hear the whole drum', ok: false, power: 'phantom', feedback: 'On a loud stage, an omni that far away hears the band and the monitors. And an omni condenser needs phantom, which this input lacks.' },
      { id: 'e', label: 'Dynamic right against the head so the hands work around it', ok: false, power: 'none', feedback: 'The hands’ path comes first: never put a mic in the way of the playing.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Close, directional pickup helps against stage spill and feedback', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, BASS_REASON],
    explain: 'Two setups pass, both with dynamic mics. What counts is the reasoning: a sensible starting point, clear of the hands, and a mic that works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'A struck head vibrates in several shapes at once. Before you step through: which stroke sets more of the higher-pitched shapes moving?', options: ['A stroke at the edge', 'A stroke in the middle', 'Both the same'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE), then try STROKE at the middle and at the edge.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from 30 cm to 15 cm from the head. What changes most?', options: ['More isolation and detail', 'More of the room', 'Nothing'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'Where does this supercardioid reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is the tonbak?',
    options: ['A goblet drum with one skin head, open at the bottom', 'A pair of small drums tuned to two different pitches', 'A frame drum with jingles set into its wooden rim'],
    correct: 'A goblet drum with one skin head, open at the bottom',
    explain: 'The tonbak (also tombak) is an Iranian single-headed goblet drum, open at its narrow lower end.',
    why: {
      'A pair of small drums tuned to two different pitches': 'That describes a pair like the tabla. The tonbak is one goblet drum.',
      'A frame drum with jingles set into its wooden rim': 'That is a drum from the tambourine family. The tonbak has a goblet body and no jingles.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'How is the tonbak usually played?',
    options: ['Held across the lap, struck with the fingers and hands', 'Set on a stand and struck with a pair of sticks', 'Held upright between the knees and struck with a beater'],
    correct: 'Held across the lap, struck with the fingers and hands',
    explain: 'The player holds it across the lap and plays it with the fingers and hands — deep strokes, edge strokes, rolls and quiet finger work. Ask the player how they hold it.',
    why: {
      'Set on a stand and struck with a pair of sticks': 'It is a hand drum; the fingers and hands make its whole vocabulary.',
      'Held upright between the knees and struck with a beater': 'It rests across the lap and is played with the hands.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A stroke near the middle of the head sounds deeper than one at the edge. Why?',
    options: ['It drives mostly the low, ring-shaped vibrations', 'The middle of the skin is thicker than the edge', 'It pushes air out of the bottom faster than an edge stroke'],
    correct: 'It drives mostly the low, ring-shaped vibrations',
    explain: 'A stroke drives each shape only as much as that shape moves where the stroke lands. Near the middle, it drives mostly the low, ring-shaped ones; at the edge, it drives many higher ones too.',
    why: {
      'The middle of the skin is thicker than the edge': 'The skin is one piece; the difference is which vibration shapes the stroke reaches.',
      'It pushes air out of the bottom faster than an edge stroke': 'The air at the opening can add some low resonance, but the deep sound starts with the head’s low vibration shapes.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Where does most of the tonbak’s sound leave the drum?',
    options: ['From the head, with some from the open lower end', 'From the open lower end, with a little from the head', 'From the wooden body, evenly all around the drum'],
    correct: 'From the head, with some from the open lower end',
    explain: 'The head radiates most of the sound. Some resonance leaves the opening, so an extra mic can go there, but the opening is not a second head.',
    why: {
      'From the open lower end, with a little from the head': 'The other way around: the head is the main source.',
      'From the wooden body, evenly all around the drum': 'The body shapes the sound, but the head moves the most air.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'When you place a mic close to the tonbak, what should you think about first?',
    options: ['The hands’ full paths and the player’s movement', 'The exact distance that the starting point names', 'The shortest cable run from the stand to the mixer'],
    correct: 'The hands’ full paths and the player’s movement',
    explain: 'Hand clearance takes priority over every number: keep the capsule and stand outside the whole playing space, vigorous passages included.',
    why: {
      'The exact distance that the starting point names': 'That distance is only a starting point; room for the hands comes first.',
      'The shortest cable run from the stand to the mixer': 'A tidy cable matters, but never more than the player’s space.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: 'Your mic is rated for a very high SPL. What does that tell you about sitting by the drum through a long soundcheck?',
    options: ['Nothing — it is the mic’s distortion limit, not a hearing limit', 'It is safe for as long as the drum stays below the mic’s rated level', 'It is safe as long as the mic sits closer than you do'],
    correct: 'Nothing — it is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
    why: {
      'It is safe for as long as the drum stays below the mic’s rated level': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      'It is safe as long as the mic sits closer than you do': 'Where the mic sits says nothing about your ears.',
    },
  },
];

export const M12_LESSON: Lesson = {
  id: 'M12',
  labId: 'drums',
  title: 'Tonbak',
  subtitle: 'The Persian goblet drum: one head, many strokes',
  noun: { one: 'tonbak', many: 'tonbaks' },
  model: TONBAK_MODEL,
  micTypeIds: ['sdcCard', 'instDynCard'],
  zones: TONBAK_ZONES,
  setupPairs: [{ label: 'A head mic and a mic at the lower opening', A: { zone: 'tb.A', typeId: 'sdcCard' }, B: { zone: 'tb.D', typeId: 'sdcCard' } }],
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The tonbak (also spelled tombak) is an Iranian goblet drum: one skin head stretched over a wide bowl, a narrow neck, and a flared foot that is open at the bottom.', src: 'MET-89.4.304' },
    { title: 'WHERE YOU MEET IT', text: 'In Persian classical and folk music, solo and with other instruments and voices — on stage and in the studio. Tonbaks vary, and not all of them are wooden, so look at the drum in front of you.', src: 'MET-89.4.304 / MET-89.4.332' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'A wide vocabulary from one head: deep strokes near the middle, bright strokes at the edge, rolls and quiet finger work. Let the player name their strokes, and ask what must stay audible.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'The wooden example drawn here is about 41 cm (16 in) long with a 25.4 cm (10 in) head. Here the drum lies level across the lap, and the head faces the player’s right. This is one possible posture; players differ.', src: 'MET-89.4.304' },
  ],
  sound: {
    stages: [
      { title: 'A stroke lands', text: 'The fingers or hand strike the head. A stroke near the middle gives the deep sound. A stroke at the edge gives the bright sound.' },
      { title: 'The head moves', text: 'The head vibrates in several shapes at once, and where the stroke lands decides which ones. The movement is drawn here much larger than it really is.' },
      { title: 'The air inside moves', text: 'The moving head pushes and pulls the air inside the bowl; through the narrow neck some air and sound reach the open lower end. At the lowest pitches, as the head moves in, the air just outside it thins while air is pushed out of the opening: a mic at the opening hears a push while a mic at the head hears a pull.' },
      { title: 'Sound leaves', text: 'Most of the sound leaves the head, toward the player’s right; some leaves the open lower end. The bowl and the air inside shape how the drum rings.' },
    ],
    attack: 'The start of each stroke: the hand’s brief contact with the head. A mic close to where the stroke lands tends to hear more of this attack, including the sound of the fingers on the head.',
    body: 'The ring after the stroke: the head, the air inside and the body together. It leaves mostly from the head, with some from the open end. These are tendencies; drums and players vary.',
    head: { diameterMm: T_R * 2, rods: 0, label: '25.4 cm (10 in) head, seen from the player’s right', strikeSrc: 'MET-89.4.304' },
  },
  setting: {
    items: [
      { id: 'drum', label: 'the tonbak, across the lap', short: 'TONBAK', note: 'Held across the lap, head to the player’s right in this drawing. Note how the player really holds it — and do not move the drum to suit a mic.', prov: { kind: 'illustrative', reason: 'posture: a drawing default the owner checks' }, tag: 'THE DRUM', scene: 'all' },
      { id: 'player', label: 'the player and their hands', short: 'PLAYER', note: 'The hands move over the head and its edge, sometimes vigorously. Their whole path is the player’s space: no mic, stand or cable in it.', prov: { kind: 'illustrative', reason: 'a seated player: a drawing default' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'chair', label: 'the chair and the legs', short: 'LEGS', note: 'The drum rests on the lap, and the legs and feet move too. Keep stands clear of them.', prov: { kind: 'illustrative', reason: 'a drawing default' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'wedge', label: 'the player’s wedge', short: 'WEDGE', note: 'On a live stage, this is a floor monitor downstage, facing back toward the player. Check the mic’s real pattern before you place the wedge.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'band', label: 'other players', short: 'BAND', note: 'Louder players on the stage are the reason to start with a close, directional mic.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Listen from here first, without amplification. The mic usually comes from this side.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'MIC SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a quiet studio, a farther mic or a room mic can add the sound of the room, if the room sounds good.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors, louder neighbors and a PA. Start with one directional mic and only the monitor level the player needs; check the mic’s real pattern before placing a wedge.',
    studio: 'STUDIO: headphones instead of monitor speakers, time to compare, and a room that may add something — compare positions at matched loudness.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic setup for a given tonbak, player and room, describe an alternative, and say what would justify a second mic. With a real player’s agreement, log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'mic', label: 'Mic and pattern', kind: 'text' },
      { id: 'target', label: 'Target, approximate distance and angle', kind: 'text' },
      { id: 'posture', label: 'The player’s posture', kind: 'text' },
      { id: 'gain', label: 'Input gain or pad', kind: 'text' },
      { id: 'balance', label: 'Balance of deep, edge and quiet strokes', kind: 'text' },
      { id: 'second', label: 'Second mic: what it added, polarity result', kind: 'text' },
      { id: 'notes', label: 'Monitoring, player feedback, your revision', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The player’s posture and the head’s orientation (across the lap, head to the right, the drum level, 620 mm high): drawing defaults — a player’s check is needed.', dims: [] },
    { text: 'The waist and foot diameters come from a brass example’s proportions scaled to the wooden head; the opening (110 mm) and the bowl’s shape are drawing defaults.', dims: [] },
    { text: 'The hands’ reach, the body and the lap: ILLUSTRATIVE keep-outs for the owner to check.', dims: [] },
    { text: 'Every tonbak position is the lesson’s own trial: no published tonbak miking figure exists.', dims: [] },
  ],
  live: {
    wedges: [
      { id: 'wedge', label: 'the player’s wedge, downstage, facing back toward the player', short: 'WEDGE', p: { x: 1500, y: 0, z: 350 }, lift: 150, faces: { x: -1, y: 0, z: -0.2 }, note: 'Downstage of the player, on the audience side — where a mic aimed back at the drum points its rear.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
      { id: 'side', label: 'a side-fill monitor across the stage', short: 'SIDE FILL', p: { x: 300, y: 0, z: 1500 }, lift: 150, faces: { x: 0, y: 0, z: -1 }, note: 'Off to the player’s right, out to the mic’s side: a cardioid’s null cannot reach it, but a supercardioid’s, turned toward it, can. Distance and level still do most of the work.', prov: { kind: 'illustrative', reason: 'a typical stage layout' } },
    ],
  },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. These starting points are based on how microphones behave, and every drum, player and room is different. Move the mic, experiment, and trust your ears and the player. The lab is silent and draws a simplified picture: one wooden tonbak, a seated posture the player may not use, head motion drawn larger, mic patterns as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Keep clear of the hands.',
};
