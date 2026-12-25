/**
 * M13 TABLA — the lesson as DATA. Words from the owner's lesson
 * (docs/labs/miking/source_text/Tabla-Miking-Lesson.txt; "L<n>" in comments
 * only), research in docs/labs/miking/tabla/, corrections in
 * CORRECTIONS_LOG.md (TA-01 …). Owner ruling 2026-10-04: suggested starting
 * points, no sources, brands or badges on screen. FULLY SILENT.
 *
 * One documented close distance exists (3–4 in from the heads, L21); every
 * other position is the lesson's own trial. On screen they are simply
 * suggested starting points, with the honest note that every player,
 * pair and room differ.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import { TABLA_MODEL, TABLA_ZONES } from './geometry.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the tabla',
    goal: 'Get to know the tabla — the two drums, where you meet them, what they do in the music, and their parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'One instrument, two drums: the smaller wooden dayan with its black patch in the middle, and the larger bayan with its patch off-center. Ringing and damped strokes, the bayan’s pitch glides and quiet finger work all belong to the player’s sound.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a stroke becomes sound on each drum, what the black patch does, and why the bayan’s pitch can move.',
    credit: { scenarios: ['ta.snd.1', 'ta.snd.2', 'ta.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'The black patch’s weight lets the dayan ring with a clear pitch. The bayan’s patch sits off-center, and pressing the head with the heel of the hand bends its pitch — so the bayan hand moves across the head all the time.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know how the player sits, where the hands move, what a stage and a studio add — and what to do before you place any mic.',
    credit: { scenarios: ['ta.set.1', 'ta.set.2', 'ta.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The player’s seating, supports and hands come first: the mic fits around them. Ask the player to name the strokes in their own words, agree on the tabla’s role and the balance between the drums, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose mics for the tabla by their properties — pattern, power, size and mount — not by their brand.',
    credit: { scenarios: ['ta.mic.1', 'ta.mic.2', 'ta.mic.3', 'ta.mic.4', 'ta.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'One condenser can pick up both drums together, and one per drum gives separate control. Try dynamic mics on a loud stage, a coincident pair for stereo, and an omni to compare in a quiet room. The bayan does not need a large diaphragm. A stand is the default.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — from the audience side, clear of both hands — then move the mic and see what changes.',
    credit: { scenarios: ['ta.place.1', 'ta.place.2', 'ta.place.3', 'ta.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of the player, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Distance, viewpoint and angle are separate things to try, one at a time. If one drum dominates, move toward the weaker one rather than only turning the mic. Keeping both hands’ paths clear matters more than any distance number.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do.',
    credit: { scenarios: ['ta.ctx.1', 'ta.ctx.2', 'ta.ctx.studio', 'ta.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear sides and hears a little straight behind. Start with the fewest mics that give the balance, and only the monitor level the player needs.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'Put one mic on each drum: see what polarity does and does not change, and judge the pair in mono.',
    credit: { scenarios: ['ta.two.1', 'ta.two.2', 'ta.two.3', 'ta.two.4'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Each mic also hears the other drum. Flipping polarity turns the signal upside down; it does not remove a delay. Check the pair in mono with both drums, the glides and ordinary movement — and keep the setup that holds up across the passage.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Move the mic before reaching for EQ: change the target, viewpoint and distance first. Keep a filter only after you hear what it removes from the bayan.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up the tabla in the right order, choose and justify a setup for each of two briefs, and say why you chose your number of mics.',
    credit: { scenarios: ['ta.prac.order', 'ta.prac.gain', 'ta.prac.setup1', 'ta.prac.setup2', 'ta.prac.3', 'ta.mix.1', 'ta.mix.2', 'ta.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real tabla and player.' },
    takeaway: 'To pass, give the player room to play, get the intended balance between the drums, keep quiet strokes audible and loud passages clean, and check in mono. More than one setup can pass.',
  },
};

/* Lesson lines in comments only: ta.snd.* L13-L16 · ta.set.* L17-L18 ·
 * ta.mic.* L26-L49 · ta.place.* L51-L59 · ta.ctx.* L76-L83 · ta.two.* L67-L75 ·
 * ta.prac.* / ta.mix.* L115-L124. */
const scenarios: MikingScenario[] = [
  {
    id: 'ta.snd.1',
    page: 'sound',
    prompt: 'What does the black patch in the middle of the dayan’s head do?',
    options: ['Its weight lets the dayan ring with a clear pitch', 'It protects the skin from the player’s fingernails', 'It stops the head from ringing, for a dry sound'],
    correct: 'Its weight lets the dayan ring with a clear pitch',
    explain: 'The patch is built up in layers on the head. Its added weight changes how the head vibrates, so the dayan rings with a clear, pitched tone. The player tunes it — never the engineer.',
    why: {
      'It protects the skin from the player’s fingernails': 'Its job is musical: its weight changes how the head vibrates.',
      'It stops the head from ringing, for a dry sound': 'The opposite: the patch is what lets the dayan ring with a clear pitch. The damped strokes come from the hands.',
    },
  },
  {
    id: 'ta.snd.2',
    page: 'sound',
    prompt: 'Where does the bayan’s black patch sit?',
    options: ['Off-center, unlike the dayan’s', 'In the middle, as on the dayan', 'Nowhere: the bayan’s head is plain'],
    correct: 'Off-center, unlike the dayan’s',
    explain: 'On the bayan the patch sits off-center — unlike the dayan’s centered patch. Do not copy one drum’s layout onto the other: look at the drum in front of you.',
    why: {
      'In the middle, as on the dayan': 'That is the dayan. The bayan’s patch is off-center.',
      'Nowhere: the bayan’s head is plain': 'The bayan has a black patch too — off-center, away from where the heel of the hand rests and presses.',
    },
  },
  {
    id: 'ta.snd.3',
    page: 'sound',
    prompt: 'The player presses the bayan’s head with the heel of the hand while it rings. What happens?',
    options: ['The pitch bends — it is part of the music', 'The drum mutes, so the next stroke is clear', 'Nothing a mic can pick up: it only feels different'],
    correct: 'The pitch bends — it is part of the music',
    explain: 'Pressing the head raises its tension, so the bayan’s pitch glides. The hand moves across the head all the time: a mic must never force the player to stop doing it.',
    why: {
      'The drum mutes, so the next stroke is clear': 'A press while it rings bends the pitch; damped strokes are a different gesture.',
      'Nothing a mic can pick up: it only feels different': 'The glide is clearly audible — one of the things the mic must keep.',
    },
  },
  {
    id: 'ta.set.1',
    page: 'setting',
    prompt: 'A microphone channel is labeled “right”. Which drum is it?',
    options: ['You cannot tell: look at which drum the mic is on', 'The dayan, since it sits on the player’s right side', 'The bayan, since “right” means the audience’s right'],
    correct: 'You cannot tell: look at which drum the mic is on',
    explain: 'Name each drum by what it is. “Right” can mean the player’s right or the audience’s, and some players set the drums the other way around.',
    why: {
      'The dayan, since it sits on the player’s right side': 'Often — but not always: some players set them the other way, and “right” depends on the viewpoint.',
      'The bayan, since “right” means the audience’s right': '“Right” depends on who is looking. Label channels by the drum.',
    },
  },
  {
    id: 'ta.set.2',
    page: 'setting',
    prompt: 'The dayan sounds a little dull to you. What do you do about the heads?',
    options: ['Nothing — tuning and the heads are the player’s', 'Wet the head slightly to brighten it up', 'Tap the tuning blocks down a little to raise its pitch'],
    correct: 'Nothing — tuning and the heads are the player’s',
    explain: 'Leave tuning and head treatment to the player. Move the mic, or ask the player what they want to hear — never alter the drum.',
    why: {
      'Wet the head slightly to brighten it up': 'Never wet, heat, tape or alter the heads. They are the player’s.',
      'Tap the tuning blocks down a little to raise its pitch': 'Tuning is the player’s job, not the engineer’s.',
    },
  },
  {
    id: 'ta.set.3',
    page: 'setting',
    prompt: 'Before any mic goes up, what do you ask the player to play?',
    options: ['Ringing, damped and open strokes, glides, and a real passage', 'Both drums struck together as hard as possible, for the gain', 'A single ringing stroke on the dayan, to judge its tone'],
    correct: 'Ringing, damped and open strokes, glides, and a real passage',
    explain: 'Ask for a short repeated passage with ringing and damped strokes on the dayan, open tones and pressure glides on the bayan, combined strokes and quiet finger work. Use the player’s own names for the strokes. Hear the passage unamplified first.',
    why: {
      'Both drums struck together as hard as possible, for the gain': 'The loudest strokes matter for gain, but the quiet ones must survive too.',
      'A single ringing stroke on the dayan, to judge its tone': 'One stroke shows only one sound from one drum. Hear the full range of strokes on both drums.',
    },
  },
  {
    id: 'ta.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Which drum’s head does the player’s hand keep sliding across?',
    options: ['The bayan’s, pressing to bend the pitch', 'The dayan’s, sliding to change the strokes', 'Neither: both hands stay on the black patches'],
    correct: 'The bayan’s, pressing to bend the pitch',
    explain: 'The heel of the hand presses and slides on the bayan to bend its pitch. A bayan mic needs room for that movement.',
    why: {
      'The dayan’s, sliding to change the strokes': 'The dayan’s fingers move between strokes, but the pressing glide is the bayan’s.',
      'Neither: both hands stay on the black patches': 'The hands move a lot. On the bayan, the heel of the hand slides across the head while it rings.',
    },
  },
  {
    id: 'ta.mic.1',
    page: 'microphone',
    prompt: 'Does the bayan need a large-diaphragm mic for its low frequencies?',
    options: ['No — check the mic’s full response and its placement', 'Yes, small diaphragms cannot pick up low frequencies', 'Yes, unless you place the mic within a few centimeters'],
    correct: 'No — check the mic’s full response and its placement',
    explain: 'A small diaphragm does not mean weak lows, and a large one is not required for the bayan. Check the actual mic’s response and compare by ear.',
    why: {
      'Yes, small diaphragms cannot pick up low frequencies': 'Diaphragm size alone does not decide the low end. Check the response.',
      'Yes, unless you place the mic within a few centimeters': 'Moving closer changes the balance, but the bayan does not need a large diaphragm at any distance.',
    },
  },
  {
    id: 'ta.mic.2',
    page: 'microphone',
    prompt: 'A clip that grips a drum’s metal hoop would hold a mic close to the dayan. Do you use it?',
    options: ['Not unless it is made for tabla and the player agrees', 'Yes, on the straps, where the clip cannot touch the head', 'Yes, as long as the clip is padded where it grips'],
    correct: 'Not unless it is made for tabla and the player agrees',
    explain: 'Never assume a drum-kit hoop clip is safe on tabla straps, skin or a decorated shell. Use a low stand or a boom. Use a clip only when it is approved for the instrument and the player accepts it.',
    why: {
      'Yes, on the straps, where the clip cannot touch the head': 'The straps hold the tuning. A clip there can shift it — and it is not made for them.',
      'Yes, as long as the clip is padded where it grips': 'Padding does not make a hoop clip right for a tabla.',
    },
  },
  {
    id: 'ta.mic.3',
    page: 'microphone',
    prompt: 'Close in, the bayan sounds thicker. Is that always proximity effect?',
    options: ['Not necessarily — the target and the room can do it too', 'Yes, extra low end close in can only be proximity effect', 'Yes, unless the mic you are using is a condenser'],
    correct: 'Not necessarily — the target and the room can do it too',
    explain: 'A directional mic can boost the low end when it is close to a source. How much depends on the mic and the source. An omni has no such effect. A different target or a room resonance can also thicken the bayan.',
    why: {
      'Yes, extra low end close in can only be proximity effect': 'A different target or a room resonance can change the lows too — and an omni has no proximity effect.',
      'Yes, unless the mic you are using is a condenser': 'Proximity effect depends on the pattern, not on whether the mic is a condenser.',
    },
  },
  {
    id: 'ta.mic.4',
    page: 'microphone',
    prompt: 'A small mic needs power through an adapter. Its connector looks like the one on your cable. What do you check?',
    options: ['The mic’s manual, to find the correct powering adapter', 'Nothing: if the connector fits, the power is right', 'That phantom is switched off, since small mics do not need power'],
    correct: 'The mic’s manual, to find the correct powering adapter',
    explain: 'Confirm the right powering adapter for a miniature mic. Never connect it just because the connector looks right.',
    why: {
      'Nothing: if the connector fits, the power is right': 'Connectors that look alike can carry different power. Check the manual.',
      'That phantom is switched off, since small mics do not need power': 'Many small condensers do need power — through the right adapter.',
    },
  },
  {
    id: 'ta.place.1',
    page: 'placement',
    prompt: 'One mic, in front of and above the area between the heads. The dayan dominates. What do you try first?',
    options: ['Move the mic toward the bayan, in small steps', 'Turn the mic toward the bayan without moving it', 'Ask the player to play the dayan more softly'],
    correct: 'Move the mic toward the bayan, in small steps',
    explain: 'Move the capsule toward the weaker drum in small steps. Turning in place can put one drum further off-axis — compare moving with only turning.',
    why: {
      'Turn the mic toward the bayan without moving it': 'Turning alone can put the dayan further off-axis without improving the bayan. Moving changes the view.',
      'Ask the player to play the dayan more softly': 'The player’s balance is the goal: move the mic.',
    },
  },
  {
    id: 'ta.place.2',
    page: 'placement',
    prompt: 'One mic per drum. Where on the head do you aim first?',
    options: ['Between the patch and the edge, then a spot the player suggests', 'Right at the black patch, where the stroke lands', 'At the rim, where the brightest part of the sound leaves the head'],
    correct: 'Between the patch and the edge, then a spot the player suggests',
    explain: 'Try a target between the black patch and the outer playing area, then another chosen with the player. The patch, the rim and the center are not the only useful places to aim.',
    why: {
      'Right at the black patch, where the stroke lands': 'The patch is one area among several; try it as a comparison, not as the rule.',
      'At the rim, where the brightest part of the sound leaves the head': 'The rim is one area among several; aiming there can also bring the mic into the hand’s path.',
    },
  },
  {
    id: 'ta.place.3',
    page: 'placement',
    prompt: 'The bayan’s level jumps up and down during the glides. What do you check first?',
    options: ['Whether the hand blocks the capsule, or the drum moves', 'The compressor, to hold the level steady', 'The gain, turned down so the peaks of the glides stay low'],
    correct: 'Whether the hand blocks the capsule, or the drum moves',
    explain: 'Level changes during pitch glides often mean that the moving hand is blocking the mic, or that the drum is shifting. Move the mic so the player can perform naturally.',
    why: {
      'The compressor, to hold the level steady': 'Processing can hide a placement problem. Find the cause first.',
      'The gain, turned down so the peaks of the glides stay low': 'Less gain does not stop the hand blocking the mic.',
    },
  },
  {
    id: 'ta.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What must a mic on the bayan leave room for?',
    options: ['The heel of the hand pressing and sliding across the head', 'The black patch, so that it can dry out between the strokes', 'The cloth ring, so the drum can rock freely on it'],
    correct: 'The heel of the hand pressing and sliding across the head',
    explain: 'The pressing glides are part of the music. The mic must never force the player to give them up, and it must never sit where the hand can knock it.',
    why: {
      'The black patch, so that it can dry out between the strokes': 'The patch is part of the head; the hand’s path is what a mic must clear.',
      'The cloth ring, so the drum can rock freely on it': 'The ring holds the drum steady; the hand’s movement is what to leave room for.',
    },
  },
  {
    id: 'ta.ctx.1',
    page: 'context',
    prompt: 'Live, the stage is so loud that the quiet strokes vanish. What do you do?',
    options: ['Talk about stage balance and positions with the players', 'Turn up the gain until the quiet strokes come back', 'Add a gate so that only the tabla’s own strokes come through'],
    correct: 'Talk about stage balance and positions with the players',
    explain: 'Raising gain alone does not solve a stage that is too loud. Place each mic close to what it should pick up, give only the monitor level needed, and discuss the stage balance.',
    why: {
      'Turn up the gain until the quiet strokes come back': 'More gain raises the stage sound and the feedback risk with them.',
      'Add a gate so that only the tabla’s own strokes come through': 'A gate can cut the quiet strokes off entirely.',
    },
  },
  {
    id: 'ta.ctx.2',
    page: 'context',
    prompt: 'Your stage mic is a supercardioid. Where does it reject the wedge the most?',
    options: ['Toward its rear sides, near 126°', 'Straight behind it, at 180°', 'Off to one side of it, at 90°'],
    correct: 'Toward its rear sides, near 126°',
    explain: 'On the ideal pattern the nulls sit about 126° off the front. Straight behind, it still hears a little through a small rear lobe; at the side it hears more. A narrower front pattern is not automatic protection from feedback: check the real pattern.',
    why: {
      'Straight behind it, at 180°': 'It still picks up a little there, in its small rear lobe (about 12 dB down). The nulls are toward the rear sides.',
      'Off to one side of it, at 90°': 'At the side it hears even more (about 9 dB down on the ideal pattern) than straight behind.',
    },
  },
  {
    id: 'ta.ctx.studio',
    page: 'context',
    prompt: 'Solo tabla in a good studio. When is a coincident stereo pair worth it?',
    options: ['When a stereo picture suits the room and the mix', 'Whenever there are two drums to place left and right', 'In all sessions, because stereo captures more detail than mono'],
    correct: 'When a stereo picture suits the room and the mix',
    explain: 'A coincident pair about 50–80 cm away gives a stereo view of the two drums and some of the room. It is worth it only when stereo serves the music — not to spread the two drums hard left and right.',
    why: {
      'Whenever there are two drums to place left and right': 'Spreading the drums hard apart is not the aim; the two drums are one instrument.',
      'In all sessions, because stereo captures more detail than mono': 'Stereo adds space, not detail — and it must still survive in mono.',
    },
  },
  {
    id: 'ta.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Which drum rings with a clear pitch thanks to its centered black patch?',
    options: ['The dayan, the smaller wooden drum', 'The bayan, the larger kettle drum', 'Both drums, since both patches are centered'],
    correct: 'The dayan, the smaller wooden drum',
    explain: 'The dayan’s centered patch lets it ring with a clear pitch; the bayan’s patch is off-center and its pitch is bent by the hand.',
    why: {
      'The bayan, the larger kettle drum': 'The bayan’s patch is off-center; its pitch is bent by the hand.',
      'Both drums, since both patches are centered': 'Only the dayan’s patch is centered.',
    },
  },
  {
    id: 'ta.two.1',
    page: 'twoMic',
    prompt: 'You flip the bayan mic’s polarity. What happens to the arrival-time difference between the mics?',
    options: ['Nothing: polarity flips the sign; the delay stays', 'It drops to zero, so the two arrivals line up exactly', 'The delay is cut in half: the flipped copy cancels half of it'],
    correct: 'Nothing: polarity flips the sign; the delay stays',
    explain: 'Inverting a channel reverses its sign; it does not remove a difference in arrival time. No rule says that a tabla mic must be inverted.',
    why: {
      'It drops to zero, so the two arrivals line up exactly': 'The mics are still at the same distances: the delay is unchanged.',
      'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic, or delaying its channel, changes the delay.',
    },
  },
  {
    id: 'ta.two.2',
    page: 'twoMic',
    prompt: 'Why check the two tabla mics together, not only one at a time?',
    options: ['Each mic also hears the other drum', 'Each mic must be set to the same level', 'Two mics on one source cancel each other in mono'],
    correct: 'Each mic also hears the other drum',
    explain: 'The drums sit close together: each mic hears its own drum and some of the other. Angle and place them to reduce unwanted overlap, then judge the blend in mono.',
    why: {
      'Each mic must be set to the same level': 'Equal levels are not a goal: set the balance the player intends.',
      'Two mics on one source cancel each other in mono': 'They can color each other’s sound, but they do not always cancel. Judge the actual blend.',
    },
  },
  {
    id: 'ta.two.3',
    page: 'twoMic',
    prompt: 'Is one mic per drum the same as a coincident stereo pair?',
    options: ['No — each mic serves one drum; a coincident pair shares one spot', 'Yes, two mics on the tabla make a stereo pair wherever they are placed', 'Yes, as long as the two are panned hard apart'],
    correct: 'No — each mic serves one drum; a coincident pair shares one spot',
    explain: 'A coincident pair puts two capsules, usually directional, at one point, angled apart, for a stereo picture. Close mics on each drum are a different technique — and panning them is a separate decision.',
    why: {
      'Yes, two mics on the tabla make a stereo pair wherever they are placed': 'Two mics are not stereo by themselves; a coincident pair shares one point.',
      'Yes, as long as the two are panned hard apart': 'Panning is a separate decision — and spreading the drums hard apart is not the aim.',
    },
  },
  {
    id: 'ta.two.4',
    page: 'twoMic',
    prompt: 'Flipping the bayan mic’s polarity makes one stroke louder in mono. Is that the right setting?',
    options: ['Not yet — compare across both drums, the glides and the whole passage', 'Yes, a louder stroke in mono means the pair is aligned', 'Yes — but only when the two mics are the same distance from their heads'],
    correct: 'Not yet — compare across both drums, the glides and the whole passage',
    explain: 'Keep the combination that holds up across the passage — dayan, bayan, combined strokes, glides and quiet work — not the one that makes one stroke loudest.',
    why: {
      'Yes, a louder stroke in mono means the pair is aligned': 'One stroke does not stand for the whole passage. Several strokes must improve.',
      'Yes — but only when the two mics are the same distance from their heads': 'Equal distances are not proof of a good blend: each drum reaches each mic differently.',
    },
  },
  {
    id: 'ta.prac.gain',
    page: 'practice',
    prompt: 'Normal strokes sit well below the overload light, but the strongest passage lights it. What do you do?',
    options: ['Lower the input gain, or use a pad the manual allows, then re-check', 'Pull the channel fader down until the loud strokes sound clean', 'Ask the player to keep the loudest passage a little softer'],
    correct: 'Lower the input gain, or use a pad the manual allows, then re-check',
    explain: 'Find out whether the mic or the interface input overloads, and follow its manual. A lower fader does not undo clipping at the input.',
    why: {
      'Pull the channel fader down until the loud strokes sound clean': 'The overload is at the input, before the fader; a lower fader only makes it quieter.',
      'Ask the player to keep the loudest passage a little softer': 'Set the gain for what the player intends to play.',
    },
  },
  {
    id: 'ta.prac.3',
    page: 'practice',
    prompt: 'What would justify one mic per drum instead of one shared mic?',
    options: ['The drums need separate balance or more isolation', 'Two drums need two microphones, one for each of them', 'The shared mic is not loud enough on its own'],
    correct: 'The drums need separate balance or more isolation',
    explain: 'Begin with the simplest setup that meets the goal. Use one mic per drum when they need different treatment or the shared mic hears too much spill.',
    why: {
      'Two drums need two microphones, one for each of them': 'One mic can serve the pair well in a quiet room. Add a second mic only when you need it.',
      'The shared mic is not loud enough on its own': 'Level comes from gain, not from another mic.',
    },
  },
  {
    id: 'ta.mix.1',
    page: 'practice',
    prompt: 'The dayan sounds hard and clicky. What do you try before any EQ?',
    options: ['Another head target, angle or a little more distance', 'Ask the player to play the dayan with softer fingers', 'A high-pass filter set as for a kick drum'],
    correct: 'Another head target, angle or a little more distance',
    explain: 'Compare a different target, axis or distance. Keep the change only if the quiet and ringing strokes stay distinct.',
    why: {
      'Ask the player to play the dayan with softer fingers': 'The player’s sound is the goal: move the mic.',
      'A high-pass filter set as for a kick drum': 'A high-pass filter does not soften clicks — and another drum’s settings are only a rough start.',
    },
  },
  {
    id: 'ta.mix.2',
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
    id: 'ta.mix.3',
    page: 'practice',
    prompt: 'The two drum mics sound hollow together. Which change reduces the arrival-time difference?',
    options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the mics', 'Turning one mic up until it matches the other'],
    correct: 'Moving a mic so the two paths are closer to equal',
    explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth.',
    why: {
      'Flipping the polarity switch on one of the mics': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
      'Turning one mic up until it matches the other': 'Level changes the depth of the notches, not the delay.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 's.weak',
    observation: 'The bayan is weak',
    firstChecks: 'Shift the shared mic toward the bayan, or adjust its own channel and target.',
    options: ['Shift the shared mic toward the bayan, or adjust its own mic', 'Boost the lows on its channel until the bayan comes forward', 'Ask the player to hit the bayan harder all through the set'],
    correct: 'Shift the shared mic toward the bayan, or adjust its own mic',
    explain: 'Keep the change only if the glides, and the two drums together, still sound convincing.',
    why: {
      'Boost the lows on its channel until the bayan comes forward': 'EQ thickens the dayan and the room too. Move the mic first.',
      'Ask the player to hit the bayan harder all through the set': 'The player’s balance is the goal: move the mic.',
    },
  },
  {
    id: 's.thick',
    observation: 'The bayan is too thick',
    firstChecks: 'Compare more distance, another target or less room support.',
    options: ['More distance, another target or less room mic', 'A strong low cut, set the way you would for a kick drum', 'Damp the bayan’s head so it rings less'],
    correct: 'More distance, another target or less room mic',
    explain: 'Keep the change only if the bayan still has the low end the player wants.',
    why: {
      'A strong low cut, set the way you would for a kick drum': 'Never copy a kick-drum setting; listen to what a filter removes from the bayan.',
      'Damp the bayan’s head so it rings less': 'The heads are the player’s: never alter them.',
    },
  },
  {
    id: 's.click',
    observation: 'The dayan is hard or too clicky',
    firstChecks: 'Compare a different head target, angle or greater distance.',
    options: ['Another target, angle or a little more distance', 'Cut the top end until the clicks soften', 'Ask the player to avoid the ringing strokes'],
    correct: 'Another target, angle or a little more distance',
    explain: 'Keep the change only if the quiet and ringing strokes stay distinct.',
    why: {
      'Cut the top end until the clicks soften': 'Placement first; EQ also dulls the ringing strokes you want to keep.',
      'Ask the player to avoid the ringing strokes': 'Ringing strokes are part of the music, never a defect.',
    },
  },
  {
    id: 's.quiet',
    observation: 'Quiet strokes disappear',
    firstChecks: 'Check the target, the spill and any dynamics processing.',
    options: ['Target, spill and any dynamics processing', 'A gate, so the quiet strokes come through clean', 'More gain until the quiet strokes return'],
    correct: 'Target, spill and any dynamics processing',
    explain: 'Keep the change only if the detail improves without overloading the loud strokes.',
    why: {
      'A gate, so the quiet strokes come through clean': 'A gate can cut quiet strokes off entirely.',
      'More gain until the quiet strokes return': 'More gain raises the spill too, and can overload the loud strokes.',
    },
  },
  {
    id: 's.hollow',
    observation: 'The two-channel blend is hollow',
    firstChecks: 'Test the relative level, position and polarity in mono.',
    options: ['Level, position and polarity in mono, on several strokes', 'Pan the two mics hard apart so that they do not mix together', 'Invert one mic and keep it that way from now on'],
    correct: 'Level, position and polarity in mono, on several strokes',
    explain: 'Keep the change only if several strokes improve, not just one.',
    why: {
      'Pan the two mics hard apart so that they do not mix together': 'Panning hides the problem in stereo; in mono it comes back.',
      'Invert one mic and keep it that way from now on': 'Neither polarity setting is always correct; compare both.',
    },
  },
  {
    id: 's.ring',
    observation: 'Live ringing or too much spill',
    firstChecks: 'Lower the send feeding the problem, then recheck the monitor and mic placement.',
    options: ['Lower the send, then rethink the mic and monitor placement', 'Keep the level and let the ring settle on its own', 'Turn the wedge up so the player can hear through the ringing'],
    correct: 'Lower the send, then rethink the mic and monitor placement',
    explain: 'Reduce the send or output promptly, then correct the placement. Never let feedback keep ringing.',
    why: {
      'Keep the level and let the ring settle on its own': 'Ringing grows; reduce the send at once.',
      'Turn the wedge up so the player can hear through the ringing': 'Louder monitors feed the ringing and make the feedback worse.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'ta.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a tabla setup in the order you would do them.',
    steps: [
      { text: 'Identify each drum, the player’s role and the balance they want; agree on a passage', early: 'Start with the player and the two drums.' },
      { text: 'Set one shared mic from the audience side; check both hands’ full paths', early: 'Know the drums and the balance before placing a mic.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if needed', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set gain on the strongest passage and check it is clean', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare two targets, then two distances — one change at a time', early: 'Compare once the level is safe, at matched loudness.' },
      { text: 'Try one mic per drum if needed; check the pair in mono', early: 'Get the simplest setup right first.' },
      { text: 'Ask the player which setup keeps their sound; log it', early: 'Decide last, with the player.' },
    ],
    explain: 'A sensible order: the drums and the player first, the simplest setup next, safe power and gain, one change at a time, a second mic only if you need it — and the player decides with you.',
  },
];

const POWER_REASON: SetupReason = { id: 'r.power', label: 'The channels give the mics the power they need (phantom, or none)', role: 'required', feedback: 'Say how each mic is powered: the condensers here need phantom; a dynamic needs none.' };
const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point, measured from the heads', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
const CLEAR_REASON: SetupReason = { id: 'r.clear', label: 'Mics, stands and cables stay clear of both hands, the knees and the supports', role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear of the player. The bayan hand moves all the time.' };
const BRAND_REASON: SetupReason = { id: 'r.brand', label: 'It is the brand most engineers use on tabla', role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' };
const BASS_REASON: SetupReason = { id: 'r.bass', label: 'It will give the bayan the most low end', role: 'wrong', feedback: 'More low end does not make a setup pass. Aim for the balance the player wants.' };

const setupTasks: SetupTask[] = [
  {
    id: 'ta.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Solo tabla in a quiet studio with a good room; the player wants the quiet finger work to carry. Two channels; phantom power is available.',
    setups: [
      { id: 'a', label: 'One cardioid condenser about 30–50 cm in front of and above the area between the heads', ok: true, power: 'phantom', feedback: 'A simple shared picture of both drums; the mic has the phantom power it needs.' },
      { id: 'b', label: 'A coincident cardioid pair about 50–80 cm from the drums, centered on them', ok: true, power: 'phantom', feedback: 'A stereo view with some room — check it in mono.' },
      { id: 'c', label: 'Two cardioid condensers, one per drum, about 15–25 cm from each head', ok: true, power: 'phantom', feedback: 'Separate control of each drum; check the overlap in mono.' },
      { id: 'd', label: 'A drum-kit hoop clip on each drum’s straps, mic over the black patch', ok: false, power: 'phantom', feedback: 'A hoop clip is not safe on tabla straps, and the mic sits in the hands’ path.' },
      { id: 'e', label: 'Two mics panned hard left and right to separate the drums', ok: false, power: 'phantom', feedback: 'Spreading the drums hard apart is not the aim — the two drums are one instrument.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.room', label: 'A good, quiet room can add something useful to the sound', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON, BASS_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a sensible starting point measured from the heads, both hands clear, and power that matches the mics.',
  },
  {
    id: 'ta.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage with monitors; the tabla must carry over a band. Two spare inputs, both WITHOUT phantom power.',
    setups: [
      { id: 'a', label: 'Two directional dynamics, one per drum, close in and angled for separation', ok: true, power: 'none', feedback: 'Selective pickup for a loud stage; dynamics need no phantom.' },
      { id: 'b', label: 'One directional dynamic in front of and above the area between the heads', ok: true, power: 'none', feedback: 'Simple; check the balance between the drums and the quiet strokes.' },
      { id: 'c', label: 'Two cardioid condensers, one per drum', ok: false, power: 'phantom', feedback: 'A fair arrangement — but these inputs have no phantom power.' },
      { id: 'd', label: 'A coincident pair about 50–80 cm away for a stereo picture', ok: false, power: 'phantom', feedback: 'A pair far back on a loud stage hears the band and the monitors — and condensers would need phantom, which these inputs do not have.' },
      { id: 'e', label: 'A dynamic right over the bayan’s patch, where the hand presses', ok: false, power: 'none', feedback: 'The pressing hand comes first: never put a mic in its way.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Close, directional pickup helps against stage spill and feedback', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, BASS_REASON],
    explain: 'Two setups pass, both with dynamic mics. What counts is the reasoning: a sensible starting point, both hands clear, and mics that work without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: which drum’s pitch can the player bend while it rings?', options: ['The bayan', 'The dayan', 'Neither'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) on each DRUM, then try PRESS on the bayan.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: one mic is in front of the two drums, and the dayan dominates. What helps most?', options: ['Moving the mic toward the bayan', 'Only turning the mic toward the bayan', 'Moving it farther back'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'Where does this supercardioid reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What are the two drums of the tabla?',
    options: ['The smaller dayan and the larger bayan', 'A high and a low drum of the same size', 'A drum and the frame that holds it up'],
    correct: 'The smaller dayan and the larger bayan',
    explain: 'The dayan (also dahina, or simply tabla) is the smaller, wooden drum; the bayan is the larger kettle-shaped one, metal or clay.',
    why: {
      'A high and a low drum of the same size': 'They differ in size, shape and material: a smaller wooden dayan and a larger, kettle-shaped bayan.',
      'A drum and the frame that holds it up': 'Both are drums; the cloth rings only steady them.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'Where is each drum’s black patch?',
    options: ['Centered on the dayan; off-center on the bayan', 'Centered on both the dayan and the bayan', 'Off-center on the dayan; centered on the bayan'],
    correct: 'Centered on the dayan; off-center on the bayan',
    explain: 'The dayan’s patch is in the middle; the bayan’s sits off-center.',
    why: {
      'Centered on both the dayan and the bayan': 'Only the dayan’s is centered; the bayan’s sits off-center.',
      'Off-center on the dayan; centered on the bayan': 'The other way around: centered on the dayan, off-center on the bayan.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'How does the player bend the bayan’s pitch?',
    options: ['By pressing the head with the heel of the hand', 'By turning a tuning peg between the strokes', 'By striking the patch with more force'],
    correct: 'By pressing the head with the heel of the hand',
    explain: 'Pressing raises the head’s tension, so the pitch glides — the hand moves across the head all the time.',
    why: {
      'By turning a tuning peg between the strokes': 'Tuning is set before playing, at the straps and the braided rim; the glide comes from the hand pressing the head.',
      'By striking the patch with more force': 'A harder stroke is louder, but it does not make a glide. The glide comes from pressing the head.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'What lets the dayan ring with a clear pitch?',
    options: ['The weight of its centered black patch', 'Its metal body, ringing like a bell', 'The lacing, which vibrates with the head'],
    correct: 'The weight of its centered black patch',
    explain: 'The patch’s added weight changes how the head vibrates, giving the dayan its clear, pitched ring.',
    why: {
      'Its metal body, ringing like a bell': 'The dayan’s body is wood; the pitch comes from the patched head.',
      'The lacing, which vibrates with the head': 'The lacing keeps the head in tune; the weight of the patch is what makes the pitch clear.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'When you place a mic near the bayan, what matters most?',
    options: ['The hand’s full path as it presses and slides across the head', 'The exact distance that the suggested starting point gives you', 'The shortest cable run from the stand to the mixer'],
    correct: 'The hand’s full path as it presses and slides across the head',
    explain: 'Keeping clear of the hand matters more than any suggested distance. The bayan hand moves across the head all the time; a mic must never force the player to stop.',
    why: {
      'The exact distance that the suggested starting point gives you': 'That distance is only a starting point; room for the hands comes first.',
      'The shortest cable run from the stand to the mixer': 'A tidy cable matters, but never more than the player’s space.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: 'Your mic is rated for a very high SPL. What does that tell you about sitting near a loud stage through a long soundcheck?',
    options: ['Nothing — it is the mic’s distortion limit, not a hearing limit', 'It is safe for as long as the stage stays below the mic’s rated level', 'It is safe as long as the mic sits closer than you do'],
    correct: 'Nothing — it is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
    why: {
      'It is safe for as long as the stage stays below the mic’s rated level': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      'It is safe as long as the mic sits closer than you do': 'Where the mic sits says nothing about your ears.',
    },
  },
];

export const M13_LESSON: Lesson = {
  id: 'M13',
  labId: 'drums',
  title: 'Tabla',
  subtitle: 'Two drums, one instrument: the dayan and the bayan',
  noun: { one: 'tabla', many: 'tablas' },
  model: TABLA_MODEL,
  micTypeIds: ['sdcCard', 'instDynCard'],
  zones: TABLA_ZONES,
  setupPairs: [{ label: 'A mic over each drum', A: { zone: 'ta.dayan.close', typeId: 'sdcCard' }, B: { zone: 'ta.bayan.close', typeId: 'sdcCard' } }],
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The tabla is a pair of hand drums played as one instrument: the smaller, wooden dayan (also called dahina, or simply tabla) and the larger, kettle-shaped bayan, of metal or clay.', src: 'MET-TABLA' },
    { title: 'WHERE YOU MEET IT', text: 'In Hindustani (North Indian) classical music, where it is played solo or accompanies singers and other instruments, and in many other styles, on stage and in the studio. Look at the pair in front of you: sizes and materials vary.', src: 'MET-ESSAY' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'The tabla gives the music ringing and damped strokes on the dayan, open tones and pitch glides on the bayan, strokes on both together, and quiet finger work. Let the player name the strokes (bols), and agree on how prominent the bayan should be.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'The pair drawn here: a dayan about 31 cm tall and 20 cm across, a bayan about 34 cm tall and 26 cm across (one real pair, measured at its widest). The player sits on the floor, with the drums in cloth rings. This is one way to set up; players differ.', src: 'MET-TABLA' },
  ],
  sound: {
    stages: [
      { title: 'A stroke lands', text: 'The fingers strike the dayan, the bayan, or both at once. Some strokes ring; others are damped by the hand right away.' },
      { title: 'The head moves', text: 'The stroke makes the head vibrate in several shapes at once. The movement is drawn here much larger than it really is. The black patch’s weight lets the dayan’s shapes ring together as a clear pitch.' },
      { title: 'The bayan’s pitch glides', text: 'The heel of the hand presses the bayan’s head while it rings: the tension rises and the pitch bends. The hand moves across the head all the time.' },
      { title: 'Sound leaves', text: 'Sound leaves both heads, up and toward the audience; a mic on one drum also hears the other. The bodies and the air inside shape how the drums ring.' },
    ],
    attack: 'The start of each stroke: the fingers’ brief contact. A mic close to a head tends to hear more of its attack — and more finger and contact sound.',
    body: 'The ring after the stroke: the dayan’s clear pitch, the bayan’s low tone and its glides. Both drums are heard by every mic. These are only tendencies, because pairs and players vary.',
    head: { diameterMm: 145, rods: 0, label: 'the dayan’s head, seen from above (drawn about 14.5 cm across)', strikeSrc: 'MET-ESSAY' },
  },
  setting: {
    items: [
      { id: 'dayan', label: 'the dayan, on the player’s right here', short: 'DAYAN', note: 'The smaller drum, in its ring, tilted a little toward the audience. Some players set the drums the other way around: name each by what it is.', prov: { kind: 'illustrative', reason: 'a right-handed layout: a drawing default' }, tag: 'THE DRUM', scene: 'all' },
      { id: 'bayan', label: 'the bayan, on the player’s left here', short: 'BAYAN', note: 'The larger drum. The heel of the hand presses and slides across its head: its whole path is the player’s space.', prov: { kind: 'illustrative', reason: 'a right-handed layout: a drawing default' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'player', label: 'the player, seated on the floor', short: 'PLAYER', note: 'Keep the player’s knees, the drum supports and the player’s way out clear. Bring low stands or booms in from the audience side.', prov: { kind: 'illustrative', reason: 'a player seated on the floor: a drawing default' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'wedge', label: 'the player’s wedge', short: 'WEDGE', note: 'On a live stage, this is a floor monitor downstage, facing back toward the player. Check the mic’s real pattern before you place the wedge.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'band', label: 'louder neighbors', short: 'BAND', note: 'Amplified instruments nearby are the reason to start with close, directional mics and to talk about stage balance.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'SPILL', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Listen from here first, without amplification. The mics come from this side.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'MIC SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a good studio, a coincident pair or a room mic can add space — when it suits the music.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors, louder neighbors and a PA. Start with the fewest mics that give the balance you want, send only the monitor level the player needs, and check the mic’s real pattern before placing a wedge.',
    studio: 'STUDIO: you have time to compare one shared mic with one per drum, and the room may add space. Compare at matched loudness, and ask the player about the balance between the drums.',
  },
  diagnostic,
  practice: {
    task: 'Choose a setup for a given tabla, player and room, describe an alternative, and say why you chose your number of mics. With a real player’s agreement, log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'mic', label: 'Mics and patterns', kind: 'text' },
      { id: 'target', label: 'Targets, approximate distances and angles', kind: 'text' },
      { id: 'posture', label: 'The player’s seating and clearance', kind: 'text' },
      { id: 'gain', label: 'Input gain or pad', kind: 'text' },
      { id: 'balance', label: 'Dayan-to-bayan balance; quiet strokes; glides', kind: 'text' },
      { id: 'mono', label: 'Mono result and polarity', kind: 'text' },
      { id: 'notes', label: 'Monitoring, player feedback, your revision', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The heads’ diameters (dayan 145, bayan 230), the black patches’ sizes and the bayan patch’s offset away from the player: drawing defaults — the museum gives only the drums’ largest extents.', dims: [] },
    { text: 'The player’s seating, the layout (dayan on the right), the drums’ places, the support rings (60) and the tilts (15°, 10°): drawing defaults — a player’s check is needed.', dims: [] },
    { text: 'The hands’ reach, the body and the folded legs: ILLUSTRATIVE keep-outs for the owner to check.', dims: [] },
    { text: 'Only the close distance (3–4 in from the heads) has a source; every other tabla position is the lesson’s own trial.', dims: [] },
  ],
  live: {
    wedges: [
      { id: 'wedge', label: 'the player’s wedge, downstage, facing back toward the player', short: 'WEDGE', p: { x: 1400, y: 0, z: 0 }, lift: 150, faces: { x: -1, y: 0, z: 0 }, note: 'Downstage of the player, on the audience side. When a mic in front is aimed back at the pair, its rear points toward this spot.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
      { id: 'side', label: 'a side-fill monitor across the stage', short: 'SIDE FILL', p: { x: 200, y: 0, z: 1500 }, lift: 150, faces: { x: 0, y: 0, z: -1 }, note: 'Off to the player’s right, out to the mic’s side: a cardioid’s null cannot reach it, but a supercardioid’s, turned toward it, can. Distance and level still do most of the work.', prov: { kind: 'illustrative', reason: 'a typical stage layout' } },
    ],
  },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. These starting points are based on how microphones behave, and every pair, player and room is different. Move the mics, experiment, and trust your ears and the player. The lab is silent and draws a simplified picture: one pair, a seated layout the player may not use, head motion drawn larger, mic patterns as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Keep clear of both hands.',
};
