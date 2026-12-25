/**
 * M01 KICK DRUM — the lesson's pages as DATA (blueprint §7). The words come
 * from the owner's lesson (docs/labs/miking/source_text/Kick-Drum-Miking-
 * Technique-Research.txt, cited "L<n>" in COMMENTS only) with the fixes
 * logged in docs/labs/miking/CORRECTIONS_LOG.md applied.
 *
 * OWNER RULING 2026-10-04 — learner-facing presentation: suggested starting
 * points, never dogma. Learner text names NO source, brand or model and
 * carries no SOURCED / TRIAL badge: "after our research, here is where we
 * recommend you begin". The research stays mandatory and lives in docs/labs/
 * miking/ (SOURCES.md, CORRECTIONS_LOG.md) and in the code-only fields
 * (`src`, `quote`, `prov`, `unknowns`). Pinned by test/mikingLearnerText.test.ts.
 *
 * House wording: tonal changes are TENDENCIES, never results; no audio (the
 * lab is fully silent); no invented curves; no dogma words except safety.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import { micRatingCheck } from '../../engine/model/sharedItems.ts';
import { KICK_MODEL } from './geometry.ts';
import { KICK_DIMS, KICK_ZONES, L } from './model.ts';
import { KICK_COPY } from './copy.ts';
import { KIT_FILL } from '../shared/kitStage.ts';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the kick drum',
    goal: 'Get to know the kick drum — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The beater strikes the batter head, on the player’s side; the front head faces the audience, with or without a port. Work with the drum as the player brings it.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a strike becomes sound — the beater, the heads, the air inside — and where the sound leaves the drum.',
    credit: { scenarios: ['k.snd.1', 'k.snd.2', 'k.snd.3'], interactive: 'soundPath', note: 'Step through the strike to the end (or tap PLAY ONCE to run it, without sound), and answer the three checks.' },
    takeaway: 'Attack starts where the beater meets the batter head. The body of the sound — both heads, the air inside and the shell ringing together — leaves mostly through the front head and the port. A mic tends to hear more of the part it is closer to and points at, though drums vary.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know the kick’s neighbors on the kit, the player’s space, and what a stage and a studio add — and what to do before you place any mic.',
    credit: { scenarios: ['k.inst.1', 'k.inst.2', 'k.set.1'], note: 'Answer the three checks.' },
    takeaway: 'The pedal side is the player’s space: no stand, boom or cable goes through it. On stage, monitors and spill shape your choice of mic and position; in a studio, the room may help. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for this drum by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['k.mic.1', 'k.mic.2', 'k.mic.3', 'k.mic.4', 'k.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Pattern, power, size and mount decide what a mic can do here. No brand is required, no mic type is best for every job, and a mic’s maximum SPL is not a hearing limit.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — measured from the right head, aimed at it, clear of every moving part — then move the mic and see what changes.',
    credit: { scenarios: ['k.place.1', 'k.place.2', 'k.place.3', 'k.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, measured from a named head — not a rule. Distance, height and angle are separate things to try, and clearance comes first.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern rejects a loud unwanted source — and know what a pattern cannot do.',
    credit: { scenarios: ['k.ctx.1', 'k.ctx.2', 'k.ctx.studio', 'k.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the downstage wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid has a rear lobe and rejects the most toward the rear, off to each side. Real nulls are shallower than the simplified picture shows, and often shallowest in the lows. No mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See how the arrival-time difference between two mics places comb-filter notches — and what polarity does and does not change.',
    credit: { scenarios: ['k.two.1', 'k.two.2', 'k.two.3', 'k.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Flipping polarity turns the signal upside down; it does not remove a delay. 3:1 is about mics on different sources; it does not make an inside/outside pair coherent. Judge the pair in mono, at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — angle, clearance, gain staging, levels and polarity — before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say what would justify a second channel.',
    credit: { scenarios: ['k.prac.order', 'k.prac.gain', 'k.prac.setup1', 'k.prac.setup2', 'k.prac.3', 'k.mix.1', 'k.mix.2', 'k.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real drum.' },
    takeaway: 'To pass, place the mic safely, check power and level correctly, give musical reasons, and explain accurately how polarity differs from delay. A brand, a bass setting or a genre preset does not earn a pass. More than one setup can pass.',
  },
};

/*
 * THE CHECKS (reviews C1 / M2, 2026-10-04). Every item tests reasoning, not
 * recall of a brand or a number; every wrong option is a real misconception
 * of about the same length and form as the right one, and has its own
 * explanation (`why`). Lesson line refs live in these comments only:
 * k.inst.1 L7 · k.inst.2 L10 (NIOSH) · k.mic.* L11-L12, L15-L18 · k.place.*
 * L39-L40 · k.ctx.* L55-L69 · k.two.* L71-L72 · k.prac.* / k.mix.* L13,
 * L42-L49, L68, L72, L89.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'k.inst.1',
    page: 'setting',
    prompt: 'The drummer’s front head has no hole, and they want to keep it that way. What are your options?',
    options: ['Mic it from outside, or use an internal mic already properly installed', 'Cut a small port in the front head so a stand mic can reach inside the drum', 'Ask the drummer to swap in a ported head for the show before you start'],
    correct: 'Mic it from outside, or use an internal mic already properly installed',
    explain: 'With an intact front head, outside pickup is a normal option, and an internal mic that is already installed is another. Work with the drum as the player brings it.',
    why: {
      'Cut a small port in the front head so a stand mic can reach inside the drum': 'The drum is the player’s — no need to alter it to match a diagram. With an intact head, outside pickup is a normal option.',
      'Ask the drummer to swap in a ported head for the show before you start': 'The heads are the player’s choice, and the lesson works with the drum as it is. Outside pickup suits an intact head.',
    },
  },
  micRatingCheck({ id: 'k.inst.2', page: 'setting', mic: 'kick mic', loudest: 'the hardest kick' }),
  {
    id: 'k.set.1',
    page: 'setting',
    prompt: 'You need a stand for a kick mic. Which space around the drum must its base, boom and cable stay out of?',
    options: ['The pedal, the player’s feet and the path to the throne', 'The front of the drum, so the audience can see the head', 'The area under the floor tom, where its legs stand'],
    correct: 'The pedal, the player’s feet and the path to the throne',
    explain: 'The pedal side is the player’s space, and the pedal and feet there move all the time. Route stands and cables away from the pedal’s action and the walking path, and stop the drummer before anything moves.',
    why: {
      'The front of the drum, so the audience can see the head': 'Outside the front head is a normal place for a kick mic. The space to protect is the player’s: pedal, feet and walking path.',
      'The area under the floor tom, where its legs stand': 'The drums next to the kick need room too, but what moves all the time is the pedal and the player’s feet.',
    },
  },
  {
    id: 'k.snd.1',
    page: 'sound',
    prompt: 'Where does much of the kick’s resonance leave the drum?',
    options: ['Through the front head, and through the port if there is one', 'Mostly through the shell, since it is the largest surface of all', 'Only at the batter head, where the beater strikes it'],
    correct: 'Through the front head, and through the port if there is one',
    explain: 'Both heads, the air inside and the shell ring together; the front head and the port are where much of that resonance leaves the drum — which is why a mic toward the front head tends to hear more of it.',
    why: {
      'Mostly through the shell, since it is the largest surface of all': 'The shell shapes how long the drum rings, but the heads are what move the air most; much of the resonance leaves through the front head and the port.',
      'Only at the batter head, where the beater strikes it': 'The batter head radiates too (toward the player), but the air inside drives the front head, and the port lets air out: much of the resonance leaves there.',
    },
  },
  {
    id: 'k.snd.2',
    page: 'sound',
    prompt: 'The beater strikes the exact center of the head. Which of the head’s vibration shapes can it set moving?',
    options: ['Only the ring-shaped ones; the rest have a still line there', 'All of them equally, because the whole of the head is struck', 'Only the shapes that have a still line across the center'],
    correct: 'Only the ring-shaped ones; the rest have a still line there',
    explain: 'A strike drives each shape only as much as that shape moves at the strike point. A shape with a still line across the head does not move at the center, so a center strike drives only the ring-shaped ones, including the lowest shape of all.',
    why: {
      'All of them equally, because the whole of the head is struck': 'The beater touches one small spot. It drives each shape only as much as that shape moves at that spot; a shape with a still line there is not driven at all.',
      'Only the shapes that have a still line across the center': 'The reverse: a still line through the center means the head does not move there in that shape, so a center strike cannot push it.',
    },
  },
  {
    id: 'k.snd.3',
    page: 'sound',
    prompt: 'Why can a mic placed at the port pick up a pop or a wind-like burst?',
    options: ['Air pushed out of the drum leaves through the port', 'The port narrows the beater’s click into a tight beam', 'The shell vibrates hardest right around the port'],
    correct: 'Air pushed out of the drum leaves through the port',
    explain: 'Each strike pushes the batter head in and squeezes the air inside; with a port, some of it rushes out there. Try changing the mic’s angle in the hole rather than pushing it farther in.',
    why: {
      'The port narrows the beater’s click into a tight beam': 'A pop or wind-like burst is moving air, not a focused click: the strike squeezes the air inside, and some leaves through the port.',
      'The shell vibrates hardest right around the port': 'The port is a hole in the front head, not part of the shell. The burst is air leaving the drum there.',
    },
  },
  {
    id: 'k.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic inside the drum, close to the batter head and facing it, hears more of which part of the sound?',
    options: ['The attack, where the beater meets the head', 'The ring that leaves through the front head', 'The shell wall, which carries the most sound'],
    correct: 'The attack, where the beater meets the head',
    explain: 'Attack starts where the beater meets the batter head, so a mic close to it and facing it tends to hear more attack, though drums vary.',
    why: {
      'The ring that leaves through the front head': 'That is the body, which leaves mostly through the front head and port — a mic toward the front head hears more of it.',
      'The shell wall, which carries the most sound': 'The heads move the most air; the shell shapes how long the drum rings. Close to the batter head it is the attack you hear more of.',
    },
  },
  {
    id: 'k.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · You move the mic stand to reach a new zone. What must its base and cable stay clear of?',
    options: ['The pedal, the player’s feet and the walking path', 'The front hoop, so the audience can see the head', 'The floor tom, so the mic picks up less of the toms'],
    correct: 'The pedal, the player’s feet and the walking path',
    explain: 'The pedal side is the player’s space. Stop the drummer, move the stand, and route the cable away from the pedal’s action and the walking path.',
    why: {
      'The front hoop, so the audience can see the head': 'Safety is not about how the drum looks. What moves all the time is the pedal and the player’s feet.',
      'The floor tom, so the mic picks up less of the toms': 'Spill is a real concern, but the base and cable must first stay out of the player’s space: pedal, feet, path.',
    },
  },
  {
    id: 'k.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · A mic just outside the front head hears more of which part of the sound?',
    options: ['The body leaving the front head and the port', 'The beater’s attack, straight from the struck head', 'Only the room, because the shell blocks the drum'],
    correct: 'The body leaving the front head and the port',
    explain: 'Much of the body leaves through the front head and the port, so an outside mic tends to hear more resonance — and, outside the drum, more of the kit and the room as well.',
    why: {
      'The beater’s attack, straight from the struck head': 'The attack starts at the batter head, on the far side of the drum from an outside mic: a mic inside, close to the batter head, hears more of it.',
      'Only the room, because the shell blocks the drum': 'The front head itself radiates toward the mic, so the mic hears the drum — plus more of the room and the kit than an inside mic.',
    },
  },
  {
    id: 'k.mic.1',
    page: 'microphone',
    prompt: 'Two kick dynamics are both specified as cardioid. You swap one for the other between soundchecks. What should you do?',
    options: ['Re-check the placement and the sound — same pattern, different response', 'Nothing — the same pattern means the same sound in the same spot', 'Move it closer, because a new mic will need more level to match the old one'],
    correct: 'Re-check the placement and the sound — same pattern, different response',
    explain: 'The pattern is one property. Kick dynamics have differently shaped frequency responses, so two cardioid kick mics are not interchangeable.',
    why: {
      'Nothing — the same pattern means the same sound in the same spot': 'The pattern is only one property. Kick mics have differently shaped responses, so they are not interchangeable.',
      'Move it closer, because a new mic will need more level to match the old one': 'Nothing says the new mic needs to be closer. Change one variable at a time and judge at matched levels.',
    },
  },
  {
    id: 'k.mic.2',
    page: 'microphone',
    prompt: 'For kick, some engineers prefer a condenser with a flatter response. What does that tell you?',
    options: ['It suits one kind of kick sound; condensers are not better in general', 'Condensers are the more accurate choice whatever the drum and the music', 'Dynamic kick mics are no longer a good choice for this job'],
    correct: 'It suits one kind of kick sound; condensers are not better in general',
    explain: 'A flatter response suits one kind of kick sound. Not every condenser is flat, and not every dynamic is less detailed — compare them by ear on the drum in front of you.',
    why: {
      'Condensers are the more accurate choice whatever the drum and the music': 'A flatter response is one aim, not a general rule. Judge it by ear on this drum, in this music.',
      'Dynamic kick mics are no longer a good choice for this job': 'Kick dynamics are a common choice, and a good one. Different approaches serve different aims.',
    },
  },
  {
    id: 'k.mic.3',
    page: 'microphone',
    prompt: 'There is no room inside for a stand, and you want a mic resting on the pillow. Which mic can you lay there?',
    options: ['One made to rest on cushioning, such as a boundary plate built for it', 'A small mic, as long as its grille points up at the beater and stays still', 'A dynamic mic, because dynamics can take the level of a kick at close range'],
    correct: 'One made to rest on cushioning, such as a boundary plate built for it',
    explain: 'A boundary plate is made to rest on a pillow or other cushioning. A stand-mounted kick mic is made to stay clear of the head and the damping — check that a mic is made to rest on cushioning before you lay it there.',
    why: {
      'A small mic, as long as its grille points up at the beater and stays still': 'Size and aim do not make it suitable. A mic made to rest on cushioning — a boundary plate — is the one to lay there.',
      'A dynamic mic, because dynamics can take the level of a kick at close range': 'Level is not the question. A stand-mounted kick dynamic is made to stay off the head and the damping.',
    },
  },
  {
    id: 'k.mic.4',
    page: 'microphone',
    prompt: 'The channel you have been given has no phantom power. Which of this page’s mic types can you still use?',
    options: ['The two kick dynamics: neither needs power to work', 'The boundary plate, since it rests inside the drum', 'The condenser, if you keep it at a distance from the head'],
    correct: 'The two kick dynamics: neither needs power to work',
    explain: 'Dynamic mics need no power. The boundary plate and the condenser are both condensers and need phantom power.',
    why: {
      'The boundary plate, since it rests inside the drum': 'Where it rests does not matter: the boundary plate is a condenser and needs phantom power.',
      'The condenser, if you keep it at a distance from the head': 'Distance does not change what this condenser needs: it still needs phantom power.',
    },
  },
  {
    id: 'k.place.1',
    page: 'placement',
    prompt: 'A starting point says 5 to 7.5 cm from the batter head. Your readout says 6 cm from the FRONT head. Are you in that zone?',
    options: ['No — the number only counts from the head it names', 'Yes — 6 cm falls inside the 5 to 7.5 cm range', 'Yes, as long as the mic is also pointed straight at the beater'],
    correct: 'No — the number only counts from the head it names',
    explain: 'A distance only means something with its reference head — which is why every readout here names it.',
    why: {
      'Yes — 6 cm falls inside the 5 to 7.5 cm range': 'Same number, wrong head. 6 cm from the front head is about 40 cm from the batter head on this drum.',
      'Yes, as long as the mic is also pointed straight at the beater': 'Aim is a separate variable. The distance is measured from the head the starting point names.',
    },
  },
  {
    id: 'k.place.2',
    page: 'placement',
    prompt: 'You move the mic from near the batter head toward the front head. What should you expect?',
    options: ['Usually more of the drum’s resonance, but check it on this drum', 'A steady rise in low bass with each centimeter that the mic moves', 'A fixed drop in attack, by an amount you can read off a chart'],
    correct: 'Usually more of the drum’s resonance, but check it on this drum',
    explain: 'That is a common tendency, and drums vary. Proximity effect and the surface a directional mic faces also matter.',
    why: {
      'A steady rise in low bass with each centimeter that the mic moves': 'Proximity effect and the surface the mic faces change the lows too, so moving the mic does not always change the bass the same way.',
      'A fixed drop in attack, by an amount you can read off a chart': 'These are tendencies, not fixed amounts. Drums vary — check it on this drum.',
    },
  },
  {
    id: 'k.place.3',
    page: 'placement',
    prompt: 'A friend says: “The deeper into the drum, the more bass — every time.” What is the best reply?',
    options: ['Partly: near a head a directional mic boosts lows, but drums vary', 'Right — the inside of the drum is simply where all the bass is', 'Wrong — the outside of the front head is where the bass really is'],
    correct: 'Partly: near a head a directional mic boosts lows, but drums vary',
    explain: 'A directional mic close to a radiating head boosts its own lows (proximity effect). The surface the mic faces, the mic itself and the drum all matter, so check by ear.',
    why: {
      'Right — the inside of the drum is simply where all the bass is': 'A starting point close to the batter head can give the most low end, but that comes from the proximity effect. It is not a rule about depth.',
      'Wrong — the outside of the front head is where the bass really is': 'That is the same oversimplification the other way around. The surface the mic faces, the mic itself and the drum all matter.',
    },
  },
  {
    id: 'k.ctx.1',
    page: 'context',
    prompt: 'On a live stage, what are good reasons to use a close, directional mic on the kick?',
    options: ['Stage spill and the gain available before feedback', 'Directional mics give a louder kick than other types', 'The room sound is usually more useful on a stage'],
    correct: 'Stage spill and the gain available before feedback',
    explain: 'Those are common reasons in a live show. In the studio, a mic outside the drum or farther away may help when the room adds something useful.',
    why: {
      'Directional mics give a louder kick than other types': 'A pattern decides what a mic rejects, not how loud the kick is. In a live show, the reasons are spill and feedback margin.',
      'The room sound is usually more useful on a stage': 'That is a reason in the studio, not on a stage: a more distant mic can help when the room adds something useful.',
    },
  },
  {
    id: 'k.ctx.2',
    page: 'context',
    prompt: 'The wedge sits directly behind a supercardioid kick mic. Is that where it rejects most?',
    options: ['No — it hears a little from behind; its nulls are off the rear axis', 'Yes — a directional mic rejects most of all directly at its back', 'Yes, as long as the mic is placed inside the drum, behind the head'],
    correct: 'No — it hears a little from behind; its nulls are off the rear axis',
    explain: 'A supercardioid has a small rear pickup lobe; its deepest rejection is toward the rear but off the axis. Check your mic’s actual pattern, then aim a null at the wedge.',
    why: {
      'Yes — a directional mic rejects most of all directly at its back': 'A cardioid rejects the most sound from directly behind it; a supercardioid has a small rear lobe there.',
      'Yes, as long as the mic is placed inside the drum, behind the head': 'Inside, the shell shields the mic, but that does not move the pattern’s nulls.',
    },
  },
  {
    id: 'k.ctx.studio',
    page: 'context',
    prompt: 'Studio session, no wedge, a good-sounding room. What could justify moving the mic from inside to outside the front head?',
    options: ['The room adds something useful to the kick in this session', 'An outside mic will pick up a louder kick than an inside one', 'Outside, it removes the spill from the rest of the kit'],
    correct: 'The room adds something useful to the kick in this session',
    explain: 'This is a common reason in the studio: a mic outside the drum or farther away may help when the room adds something useful. Check it by ear, at matched levels.',
    why: {
      'An outside mic will pick up a louder kick than an inside one': 'Sometimes it does, sometimes not — and louder is not a reason to choose a position.',
      'Outside, it removes the spill from the rest of the kit': 'The reverse: outside the drum, the kit around it is heard more.',
    },
  },
  {
    id: 'k.two.1',
    page: 'twoMic',
    prompt: 'You flip the polarity of mic B. What happens to the arrival-time difference?',
    options: ['Nothing: polarity flips the sign; the delay stays the same', 'It drops to zero, so the two arrivals now line up perfectly', 'The delay is cut in half: the flipped copy cancels half of it'],
    correct: 'Nothing: polarity flips the sign; the delay stays the same',
    explain: 'Polarity inversion reverses the signal’s sign. It does not remove a delay caused by sound reaching the mics at different times. The notches and peaks swap places, but Δt stays the same.',
    why: {
      'It drops to zero, so the two arrivals now line up perfectly': 'Flipping polarity changes the sign, not when the sound arrives — each mic is still the same distance from the drum.',
      'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic changes when the sound arrives.',
    },
  },
  {
    id: 'k.two.2',
    page: 'twoMic',
    prompt: 'Two mics hear the beater 1 ms apart. You sum the two mics at equal level with the same polarity. In a simplified model, where is the first notch?',
    options: ['500 Hz, then 1.5 kHz, 2.5 kHz …', '1 kHz, then 2 kHz, 3 kHz, 4 kHz …', '250 Hz, then 750 Hz, 1.25 kHz …'],
    correct: '500 Hz, then 1.5 kHz, 2.5 kHz …',
    explain: 'The first cancellation is where the delay is half a period: f = 1 ÷ (2 × 0.001 s) = 500 Hz, then odd multiples. Inverted, the notches sit at 0, 1 kHz, 2 kHz … instead.',
    why: {
      '1 kHz, then 2 kHz, 3 kHz, 4 kHz …': 'That is the INVERTED set (whole multiples of 1 ÷ Δt). Same polarity cancels where the delay is half a period: 500 Hz.',
      '250 Hz, then 750 Hz, 1.25 kHz …': 'That needs a 2 ms delay. With 1 ms the first notch is at 1 ÷ (2 × 0.001 s) = 500 Hz.',
    },
  },
  {
    id: 'k.two.3',
    page: 'twoMic',
    prompt: 'Does a 3:1 spacing make an inside/outside pair on one kick phase-coherent?',
    options: ['No: 3:1 is about separate sources; judge this pair in mono', 'Yes, once the outside mic is three times farther away', 'Yes, provided that both mics share the same cardioid pattern'],
    correct: 'No: 3:1 is about separate sources; judge this pair in mono',
    explain: '3:1 can reduce the spill between mics on different sources. An inside/outside pair aims at different surfaces of ONE source, so 3:1 guarantees nothing here.',
    why: {
      'Yes, once the outside mic is three times farther away': '3:1 is about spill between mics on DIFFERENT sources. This pair hears one source, so the ratio guarantees nothing.',
      'Yes, provided that both mics share the same cardioid pattern': 'Matching patterns does not line up arrival times. Judge the pair in mono, in both polarity states.',
    },
  },
  {
    id: 'k.two.4',
    page: 'twoMic',
    prompt: 'You flip mic B’s polarity and the kick suddenly sounds bigger; the sum reads 3 dB louder. What do you conclude?',
    options: ['Nothing yet: match the levels, then compare both states again in mono', 'Inverted is the better setting, so keep it that way for the whole show', 'Normal polarity was wrong, because it was quieter'],
    correct: 'Nothing yet: match the levels, then compare both states again in mono',
    explain: 'A louder version almost always sounds “better” at first. Compare at matched level, in mono and with the kit, before you decide.',
    why: {
      'Inverted is the better setting, so keep it that way for the whole show': 'A louder version almost always sounds better at first. Compare at matched level before deciding.',
      'Normal polarity was wrong, because it was quieter': 'Quieter is not wrong. Match levels, then judge which state keeps the body of the kick.',
    },
  },
  {
    id: 'k.prac.gain',
    page: 'practice',
    prompt: 'Typical strokes sit well below the overload light, but the drummer’s hardest accents light it. What do you do?',
    options: ['Lower the input gain, or use a pad the manual allows, and re-check', 'Pull the channel fader down until the loudest accents sound clean', 'Ask the drummer to hit the accents a little softer during the show'],
    correct: 'Lower the input gain, or use a pad the manual allows, and re-check',
    explain: 'Set input gain with headroom for the strongest intended strokes and watch the overload indicator. A lowered fader does not undo clipping at the input; use a pad only as the manual permits.',
    why: {
      'Pull the channel fader down until the loudest accents sound clean': 'The overload happens at the input, before the fader. A lower fader only makes the clipped sound quieter.',
      'Ask the drummer to hit the accents a little softer during the show': 'How hard to play is the player’s choice. Set the gain for the strongest strokes they intend to play.',
    },
  },
  {
    id: 'k.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second kick channel?',
    options: ['Each mic works alone; the pair adds something and holds up in mono', 'Two channels give the mix engineer more to work with later on', 'The kick needs more level in the front-of-house mix than one mic gives'],
    correct: 'Each mic works alone; the pair adds something and holds up in mono',
    explain: 'A two-mic setup blends different perspectives. If the pair loses body or becomes uneven, adjust position and level — or leave the second mic out.',
    why: {
      'Two channels give the mix engineer more to work with later on': 'More channels also add spill and interactions. A second mic should improve the combined sound.',
      'The kick needs more level in the front-of-house mix than one mic gives': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'k.mix.1',
    page: 'practice',
    prompt: 'A starting point says “20 to 30 cm”. Before you place the mic, what else do you need to know?',
    options: ['Which head it is measured from, and how the mic should be aimed', 'The brand of the drum, so the number matches its size', 'Nothing more: the number already tells you exactly where the mic goes'],
    correct: 'Which head it is measured from, and how the mic should be aimed',
    explain: 'A distance only makes sense when you know which head it is measured from. A starting point may also tell you where to aim (“facing the beater”). Clearance is one more thing to check.',
    why: {
      'The brand of the drum, so the number matches its size': 'The distance is measured from the head the starting point names; the drum’s brand does not change that.',
      'Nothing more: the number already tells you exactly where the mic goes': 'A distance means nothing without its reference head; aim and clearance are separate checks.',
    },
  },
  {
    id: 'k.mix.2',
    page: 'practice',
    prompt: 'Your monitor sits about 125° off a supercardioid’s front axis. What can you expect?',
    options: ['Strong rejection on paper; in reality less, and often least in the lows', 'Silence from the monitor, because it sits in the null', 'More pickup than straight behind, which is where it rejects the most'],
    correct: 'Strong rejection on paper; in reality less, and often least in the lows',
    explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
    why: {
      'Silence from the monitor, because it sits in the null': 'A null is infinitely deep only on paper. Real mics reject far less, and often least in the lows.',
      'More pickup than straight behind, which is where it rejects the most': 'Straight behind, a supercardioid has a small rear lobe; its deepest rejection is off the rear axis.',
    },
  },
  {
    id: 'k.mix.3',
    page: 'practice',
    prompt: 'Two kick mics sound thin together. Which change reduces the arrival-time difference itself?',
    options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the mics', 'Turning the later mic up until it matches the earlier one'],
    correct: 'Moving a mic so the two paths are closer to equal',
    explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth; neither removes the delay.',
    why: {
      'Flipping the polarity switch on one of the mics': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
      'Turning the later mic up until it matches the earlier one': 'Level changes the depth of the notches, not where they are or the delay behind them.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 's.port',
    observation: 'Sharp bursts at the port',
    firstChecks: 'Microphone angle and position relative to escaping air; then physical clearance.',
    src: 'DPA-KICK',
    options: ['The mic’s angle and position in the escaping air, then clearance', 'Push the mic farther into the port so the air no longer reaches it', 'Swap the cable first, since sharp bursts usually sound electrical'],
    correct: 'The mic’s angle and position in the escaping air, then clearance',
    explain: 'Port wind or pop can often be dealt with by changing the mic’s angle in the hole. Avoid pushing it farther in if that narrows the clearance.',
    why: {
      'Push the mic farther into the port so the air no longer reaches it': 'Pushing farther in can narrow the clearance. Changing the mic’s angle in the hole often deals with it.',
      'Swap the cable first, since sharp bursts usually sound electrical': 'Check for air from the port first: it is a known cause of bursts. Rule it out before blaming the cable.',
    },
  },
  {
    id: 's.blend',
    observation: 'Weak or inconsistent sound when two channels are combined',
    firstChecks: 'Relative levels, mono blend, both polarity states, positions, and the overhead or other open microphones.',
    options: ['Levels, the mono blend, both polarity states and other open mics', 'Turn both channels up together until the kick sounds full and solid', 'Invert the inside mic, since that one is usually the wrong one'],
    correct: 'Levels, the mono blend, both polarity states and other open mics',
    explain: 'Judge the pair together, including the overheads and other open mics.',
    why: {
      'Turn both channels up together until the kick sounds full and solid': 'More level does not fix a cancellation; it makes the thin sound louder. Check the pair together first.',
      'Invert the inside mic, since that one is usually the wrong one': 'Neither mic is “usually wrong”. Compare BOTH polarity states at matched level, in mono.',
    },
  },
  {
    id: 's.dist',
    observation: 'Distortion',
    firstChecks: 'Determine whether it starts in the mic, preamp or interface, or at a rattling part of the drum or stand; lower gain where appropriate before changing tonal controls.',
    options: ['Where it starts — mic, preamp, interface or a rattle — then gain', 'Pull the channel fader down until the distorted hits sound cleaner', 'Cut the low end with EQ so the channel has more headroom left'],
    correct: 'Where it starts — mic, preamp, interface or a rattle — then gain',
    explain: 'A lowered fader does not undo earlier clipping, and turning the signal down after the mic has overloaded cannot restore the sound.',
    why: {
      'Pull the channel fader down until the distorted hits sound cleaner': 'The fader comes after the preamp; if the preamp already clipped, a lower fader just makes the distortion quieter.',
      'Cut the low end with EQ so the channel has more headroom left': 'EQ after the input cannot undo clipping at the input. Find where it starts, and lower gain there first.',
    },
  },
  {
    id: 's.solo',
    observation: 'The kick sounds good solo but unclear in the band',
    firstChecks: 'Reevaluate its role against the bass and the rest of the kit at comparable monitoring level.',
    options: ['Its role against the bass and the kit, at a comparable level', 'Solo it again at a higher level to hear clearly what it is doing', 'Try another brand of kick mic before anything else'],
    correct: 'Its role against the bass and the kit, at a comparable level',
    explain: 'Keep comparison levels similar so louder does not win automatically, and judge the kick in the band.',
    why: {
      'Solo it again at a higher level to hear clearly what it is doing': 'Soloing the kick and turning it up tells you the least about how it works in the band. Judge it with the bass and kit at similar levels.',
      'Try another brand of kick mic before anything else': 'No brand is required. First judge the channel’s role in context, then its position.',
    },
  },
  {
    id: 's.spill',
    observation: 'Unwanted kit or stage spill',
    firstChecks: 'Reevaluate distance, aiming, actual polar pattern, and whether a second microphone is necessary.',
    options: ['Distance, aim, the actual pattern, and whether two mics are needed', 'Add another mic in closer, so that the kick drowns out the spill', 'Turn the monitors up so that the drummer hears less of the spill'],
    correct: 'Distance, aim, the actual pattern, and whether two mics are needed',
    explain: 'Check your mic’s actual pattern, aim its nulls at the spill, and open only the mics you need — extra channels add spill.',
    why: {
      'Add another mic in closer, so that the kick drowns out the spill': 'Extra open mics add spill and interactions. Open only the mics you need.',
      'Turn the monitors up so that the drummer hears less of the spill': 'Louder monitors put more sound on stage — more spill, and less margin before feedback.',
    },
  },
  {
    id: 's.contact',
    observation: 'Movement or contact risk',
    firstChecks: 'Stop the drummer, remount and reroute; do not continue the exercise until clearance is restored.',
    options: ['Stop the drummer, remount and reroute; go on once clearance is back', 'Keep going carefully, and fix the mount once the song is over', 'Tape the cable to the pedal itself so it cannot move during the song'],
    correct: 'Stop the drummer, remount and reroute; go on once clearance is back',
    explain: 'Clearance comes first: have the drummer stop before any mic moves.',
    why: {
      'Keep going carefully, and fix the mount once the song is over': 'Clearance comes first: have the drummer stop before any mic moves.',
      'Tape the cable to the pedal itself so it cannot move during the song': 'The pedal moves. Route and secure the cable AWAY from the pedal and walking paths.',
    },
  },
];

/** The lesson's one-mic setup procedure (L42-L49), with L12-L13's power and gain rules. */
const orderTasks: OrderTask[] = [
  {
    id: 'k.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic setup in the order you would do them.',
    steps: [
      { text: 'Ask the player: front head intact or ported, and what should the kick do?', early: 'Start with the player and the drum.' },
      { text: 'Choose a mic whose specs and mount suit the drum and the show', early: 'Choose the mic once you know the drum and the sound the player wants.' },
      { text: 'Have the drummer stop; mount the mic; check clearance and the cable path', early: 'You need a chosen mic before you can mount it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if the mic needs it', early: 'Power comes after the mic is mounted and its cable connected — with the outputs muted first.' },
      { text: 'Set input gain on typical AND strongest strokes, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare positions one change at a time, at matched levels', early: 'Compare only once the level is set safely — and at matched levels, so louder does not win.' },
      { text: 'Keep the simplest position that works, with safe clearance', early: 'Decide last, after comparing.' },
    ],
    explain: 'This is a sensible order. Before you connect or disconnect a mic or switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain with headroom for the strongest strokes, and watch the overload indicator.',
  },
];

const POWER_REASON: SetupReason = { id: 'r.power', label: 'This channel gives the mic the power it needs (phantom, or none)', role: 'required', feedback: 'Say how the mic is powered: the condensers here need phantom; a dynamic needs none.' };
const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point for this kind of mic, measured from the head it names', role: 'required', feedback: 'Say why it is a good place to begin, and which head it is measured from.' };
const CLEAR_REASON: SetupReason = { id: 'r.clear', label: 'The mic, mount and cable stay clear of heads, beater, damping and pedal', role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' };
const BRAND_REASON: SetupReason = { id: 'r.brand', label: 'It is the brand most engineers reach for on a kick', role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' };
const BASS_REASON: SetupReason = { id: 'r.bass', label: 'It will give the most bass of any position on the drum', role: 'wrong', feedback: 'More bass does not make a setup pass, and no position always gives the most bass.' };

/** The final task (L89): several setups pass; the reasons are what is checked. */
const setupTasks: SetupTask[] = [
  {
    id: 'k.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · An existing port in the front head. A loud club show; the drummer wants a defined attack. One channel; phantom power is available.',
    setups: [
      { id: 'a', label: 'Supercardioid kick dynamic inside, 5 to 7.5 cm from the batter head, slightly off the beater line', ok: true, power: 'none', feedback: 'A suggested starting point, close and directional for a loud stage; it tends to bring out the attack.' },
      { id: 'b', label: 'Boundary plate resting on the pillow, 2.5 to 15 cm from the batter head, grille uncovered', ok: true, power: 'phantom', feedback: 'It is made to rest on cushioning and keeps a low profile inside. It needs phantom power, which this channel has.' },
      { id: 'c', label: 'Supercardioid kick dynamic inside, 20 to 30 cm from the batter head, on the beater line', ok: true, power: 'none', feedback: 'A suggested starting point, but with a softer attack than at 5 to 7.5 cm: check that it is defined enough for this drummer. The whole assembly must clear the port edge and damping.' },
      { id: 'd', label: 'Small condenser laid on the pillow inside, so that it cannot move about', ok: false, power: 'phantom', feedback: 'A small condenser is not made to lie on the pillow: it can rattle, slide or touch the damping. Mount it clear instead.' },
      { id: 'e', label: 'Kick dynamic touching the batter head, to get the most attack possible', ok: false, power: 'none', feedback: 'Keep the mic off the head: the head is a moving part, and contact can damage both.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'Close, directional pickup helps against spill and feedback on stage', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, BASS_REASON],
    explain: 'More than one setup passes this brief. What counts is the reasoning: a sensible starting point measured from the head it names, clearance, and power that matches the mic.',
  },
  {
    id: 'k.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · Studio session. The front head is intact, and the drummer wants to keep it. The only spare input has NO phantom power.',
    setups: [
      { id: 'a', label: 'Cardioid kick dynamic outside, level with the front head', ok: true, power: 'none', feedback: 'A suggested starting point where the mic tends to hear more resonance; a dynamic needs no phantom power.' },
      { id: 'b', label: 'Supercardioid kick dynamic just outside, near the edge of the front head', ok: true, power: 'none', feedback: 'Outside pickup suits a front head with no port, and a dynamic needs no phantom.' },
      { id: 'c', label: 'Condenser just outside the front head, near its edge', ok: false, power: 'phantom', feedback: 'Outside suits an intact head, but this input has no phantom power and this condenser needs it.' },
      { id: 'd', label: 'Boundary plate resting on the pillow inside the drum', ok: false, power: 'phantom', feedback: 'There is no way in without taking the head off — and this input has no phantom power.' },
      { id: 'e', label: 'Cut a small port so a kick dynamic can go inside', ok: false, power: 'none', feedback: 'The drum is the player’s: work with it as it is rather than altering it to match a diagram.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.room', label: 'Outside, the room and the head’s ring can add something useful', role: 'optional', feedback: 'A fair reason in the studio.' }, BRAND_REASON, BASS_REASON],
    explain: 'Two outside positions pass. What counts is the reasoning: a sensible starting point, clearance, and a mic that works without phantom power.',
  },
];

/** One ungraded prediction before each rack activity (try before tell). */
const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: when the beater pushes the batter head into the drum, what does the FRONT head do?', options: ['It moves outward, away from the player', 'It moves inward, toward the beater', 'It stays still — only the struck head moves'], after: 'Now go EVENT by EVENT through the strike (or PLAY ONCE) and watch both heads.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from near the batter head toward the front head. What changes?', options: ['More attack', 'More resonance', 'It depends on this drum'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'Where will this supercardioid reject the downstage wedge best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

/*
 * THE QUICK CHECK (experienced path, LESSON_JOURNEY §2.5): 6 items, two per
 * foundation page; q.6 (hearing) is critical. Pass = 5 of 6 on the first
 * pick with q.6 right. It opens the activities; it credits NOTHING.
 */
const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'Which head does the kick pedal’s beater strike?',
    options: ['The batter head, on the player’s side', 'The front head, on the audience side', 'Either one, depending on how the pedal is set'],
    correct: 'The batter head, on the player’s side',
    explain: 'The pedal sits on the player’s side and drives the beater into the batter head; the front (resonant) head faces the audience.',
    why: {
      'The front head, on the audience side': 'The front head faces the audience and is not struck; the pedal drives the beater into the batter head on the player’s side.',
      'Either one, depending on how the pedal is set': 'The pedal clamps to the batter hoop on the player’s side; its beater strikes the batter head.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What do the two spurs on the sides of the shell do?',
    options: ['Keep the drum from creeping forward as it is played', 'Hold the front head’s hoop tight against the end of the shell', 'Lift the drum so that the port clears the floor'],
    correct: 'Keep the drum from creeping forward as it is played',
    explain: 'Legs, or spurs, on each side of the shell keep the drum from creeping. The hoops are held by claws and tension rods.',
    why: {
      'Hold the front head’s hoop tight against the end of the shell': 'Claws and tension rods hold the hoops. The spurs are legs that keep the drum from creeping.',
      'Lift the drum so that the port clears the floor': 'The port is in the front head, well clear of the floor; the spurs keep the drum from creeping forward.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A strike exactly at the center of a drumhead drives which of its vibration shapes?',
    options: ['Only the ring-shaped ones — the rest stand still there', 'All of the shapes, each one just as hard', 'Only the shapes split by a line through the center'],
    correct: 'Only the ring-shaped ones — the rest stand still there',
    explain: 'A strike drives each shape only as much as that shape moves at the strike point. A shape with a still line through the center does not move there, so a center strike does not drive it.',
    why: {
      'All of the shapes, each one just as hard': 'The beater touches one spot. It drives each shape only as much as that shape moves at that spot; a shape with a still line there is not driven at all.',
      'Only the shapes split by a line through the center': 'It is the other way around: those shapes do not move at the center, so a center strike cannot drive them.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'The beater pushes the batter head into the drum. What does the air inside do to the front head?',
    options: ['Pushes it outward, away from the player', 'Pulls it inward, toward the beater', 'Nothing — the air escapes through the shell'],
    correct: 'Pushes it outward, away from the player',
    explain: 'The batter head squeezes the air inside, and the air pushes the front head outward: the two heads are coupled through the air (with a port, some air also rushes out).',
    why: {
      'Pulls it inward, toward the beater': 'The batter head moving in squeezes the air; squeezed air pushes on the front head, so it moves outward.',
      'Nothing — the air escapes through the shell': 'The shell is closed, apart from small vent holes. The air is squeezed and pushes the front head outward; a port lets some of it out.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'Where should the cable for a kick mic run?',
    options: ['Away from the pedal and the player’s walking path', 'Along the pedal, taped down so that it cannot move', 'Under the batter hoop, close to the beater'],
    correct: 'Away from the pedal and the player’s walking path',
    explain: 'Route and secure cables so they do not snag a pedal or a walking path — the pedal side is the player’s space, and the pedal moves all the time.',
    why: {
      'Along the pedal, taped down so that it cannot move': 'The pedal moves with every stroke. Keep the cable away from its action, not taped to it.',
      'Under the batter hoop, close to the beater': 'That is where the pedal and the beater work. Route the cable away from the player’s side.',
    },
  },
  {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: 'The kick mic is rated to 174 dB SPL. What does that tell you about standing by the drum through a long soundcheck?',
    options: ['Nothing — that is the mic’s distortion limit, not a hearing limit', 'It is safe for a while, as long as the drum stays below the mic’s 174 dB', 'It is safe as long as the mic itself is inside the drum'],
    correct: 'Nothing — that is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where the person listens.',
    why: {
      'It is safe for a while, as long as the drum stays below the mic’s 174 dB': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      'It is safe as long as the mic itself is inside the drum': 'Where the mic sits says nothing about your ears. Measure where the person listens, and keep levels and time down.',
    },
  },
];

export const M01_LESSON: Lesson = {
  id: 'M01',
  labId: 'drums',
  title: 'Kick Drum',
  subtitle: 'Bass drum: inside, outside, one mic or two',
  noun: { one: 'kick', many: 'kicks' },
  model: KICK_MODEL,
  micTypeIds: ['kickDynSuper', 'kickDynCard', 'boundaryHalf', 'sdc'],
  zones: KICK_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The kick, or bass drum, is the drum of a kit that lies on its side on the floor. A foot pedal swings a beater into the head facing the player — the batter head. The other head, facing the audience, is the front (resonant) head.', src: 'DW-9000' },
    { title: 'WHERE YOU MEET IT', text: 'In the drum kits used for most band music, on stage and in the studio. The usual sizes for most styles are 22 and 24 inches across. This lesson covers both studio recording and live sound.', src: 'YMH-HUB' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'A supportive pulse, a defined attack, a resonant note — or a mix of these. Which one the player wants decides a lot about the mic and its position, so ask before you start.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'Kit bass drums are about 18 to 26 in across and usually 14 to 18 in deep. This lab draws a 22 × 18 in drum, cut open so you can see inside.', src: 'YMH-HUB' },
  ],
  sound: {
    stages: [
      { title: 'The beater strikes', text: 'The pedal swings the beater into the batter head, on the player’s side. That brief contact is where the ATTACK — the start of the sound — begins.' },
      { title: 'The batter head is pushed in', text: 'The head bows into the drum, most at the center and not at all at the hoop. This is its lowest vibration shape, with the movement drawn many times larger than it really is. Then the head springs back and rings.' },
      { title: 'The air pushes the front head', text: 'The batter head squeezes the air inside, and the air pushes the front head outward. The two heads are coupled through the air.', ported: 'The batter head squeezes the air inside; the air pushes the front head outward — and some of it rushes out through the port. That moving air is what can pop a mic placed at the port.' },
      { title: 'Sound leaves the drum', text: 'Sound leaves from both heads — the front head toward the audience, the batter head toward the player. The heads, the air and the shell ringing together are the BODY of the sound; the shell, the tuning and any damping shape how long it rings.', ported: 'Sound leaves from both heads and from the port — the front head and port toward the audience, the batter head toward the player. The heads, the air and the shell ringing together are the BODY of the sound; the shell, the tuning and any damping shape how long it rings.' },
    ],
    attack: 'The start of the sound: the beater’s brief contact with the batter head. It begins at the strike, so a mic close to the batter head and facing it tends to hear more of it.',
    body: 'The resonance: the heads, the air inside and the shell ringing together after the strike. Much of it leaves through the front head and the port, so a mic toward the front head tends to hear more of it. These are tendencies, and drums vary. Tuning and damping change how long the drum rings — the Drum Tuning Lab covers that.',
    head: { diameterMm: 22 * 25.4, rods: 10, label: '22 in batter head, seen from the player’s side', strikeSrc: 'DW-9000' },
  },
  setting: {
    items: [
      { id: 'kick', label: 'the kick drum (cut open, as on every page)', short: 'KICK', note: 'It lies on its side, with the front head toward the audience. This is the same drawing as on every other page of this lesson.', prov: { kind: 'sourced', src: 'YMH-RC', quote: 'RBB-2218 22"×18"' }, tag: 'THE DRUM', scene: 'all' },
      { id: 'pedal', label: 'bass drum pedal', short: 'PEDAL', note: 'Clamped to the batter hoop. Its footboard, beater and the player’s right foot move with every stroke: stands, booms and cables stay clear of its action.', prov: { kind: 'illustrative', reason: 'no source gives pedal dimensions' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'throne', label: 'drum throne (the player’s seat)', short: 'THRONE', note: 'The space between the throne, the pedals and the drum is the player’s. Nothing of yours goes through it, and the walking path to the throne stays clear.', prov: { kind: 'illustrative', reason: 'a typical right-handed layout; no source gives positions' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'hihat', label: 'hi-hat (left foot)', short: 'HI-HAT', note: 'Played with the left foot and the sticks, to the player’s left. A loud neighbor: a mic outside the drum hears more of the kit around it than one inside.', prov: { kind: 'illustrative', reason: 'a typical right-handed layout; no source gives positions' }, tag: 'SPILL', scene: 'kit' },
      { id: 'snare', label: 'snare drum', short: 'SNARE', note: 'Between the player’s knees, higher up than the pedal. It is a loud neighbor, close to the batter side of the kick.', prov: { kind: 'illustrative', reason: 'a typical right-handed layout; no source gives positions' }, tag: 'SPILL', scene: 'kit' },
      { id: 'tom', label: 'two rack toms (mounted above the kick)', short: 'RACK TOMS', note: 'A 10 in and a 12 in tom on a holder that stands on the kick’s shell. The holder and the toms take room over the drum: a boom’s path has to go around them.', prov: { kind: 'illustrative', reason: 'the shared 5-piece kit (kit/GEOMETRY_PROPOSAL.md §2); no source gives positions' }, tag: 'BOOM PATH', scene: 'kit', planIds: ['tom2', 'tom1'] },
      { id: 'floor', label: 'floor tom', short: 'FLOOR TOM', note: 'On the player’s right. Another neighbor a kick mic can hear.', prov: { kind: 'illustrative', reason: 'a typical right-handed layout; no source gives positions' }, tag: 'SPILL', scene: 'kit' },
      { id: 'cymbals', label: 'crash and ride cymbals (above the kit)', short: 'CYMBALS', note: 'Two crashes and a ride on boom stands, well above the drums. Loud and bright; their stands take floor space a kick mic’s stand must share.', prov: { kind: 'illustrative', reason: 'the shared 5-piece kit (kit/GEOMETRY_PROPOSAL.md §2); no source gives positions' }, tag: 'SPILL', scene: 'kit', planIds: ['crash2', 'crash1', 'ride'] },
      { id: 'fill', label: 'the drummer’s fill (monitor)', short: 'DRUM FILL', note: 'A floor monitor beside the throne so the drummer can hear the band. It sits on the drummer’s side of the kick — you will see later why no pattern rejects it there.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'downstage', label: 'a downstage wedge (another player’s monitor)', short: 'WEDGE', note: 'On the audience side of the kick, facing back toward the stage. A loud source an outside kick mic can face away from.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'The front head faces the audience. Live, the PA adds to the kick the audience already hears from the drum itself.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'In a studio there are no wedges on the floor, and the room itself can add something useful — one reason a more distant or outside mic may help.', prov: { kind: 'illustrative', reason: 'a generic room; no source gives its size' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors on the floor feed the players, the PA faces the audience, and the stage is loud. Stage spill and the limited gain available before feedback are good reasons to use a close, directional mic.',
    studio: 'STUDIO: there are no wedges on the floor, and the room may add something useful, so an outside or more distant mic may help. You can try many placements, stopping the drummer before each move.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic setup for a given drum and performance, describe an alternative position, and explain what would justify a second channel. With a real drum and the drummer’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'drum', label: 'Drum (size, heads, damping)', kind: 'text' },
      { id: 'head', label: 'Front head', kind: 'choice', choices: ['intact', 'ported'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['kick dynamic, supercardioid', 'kick dynamic, cardioid', 'boundary on cushioning', 'condenser', 'other'] },
      { id: 'pattern', label: 'Pattern', kind: 'text' },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, from which head', kind: 'text' },
      { id: 'aim', label: 'Aim', kind: 'text' },
      { id: 'notes', label: 'What you heard (in your own words)', kind: 'text' },
    ],
  },
  // INTERNAL record (never shown since the owner ruling of 2026-10-04): the
  // unknowns in words; `dims` ties each line to the placeholder dimensions it
  // covers, and validateLesson checks every placeholder is listed.
  unknowns: [
    { text: 'The real shell outside diameter of a “22 in” drum, the hoop height, the hoop-to-shell gap and how far the hoop stands past the head — drawn with placeholders.', dims: ['hHoop', 'cHoop', 'hoopInset'] },
    { text: 'The floor line: whether both hoops touch the floor and how much the spurs lift the drum — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The spurs’ position along the shell, their angle and length — drawn illustratively.', dims: ['spurX'] },
    { text: 'Where an offset port sits (its distance from the center and its clock angle) — drawn illustratively; never a readout reference.', dims: ['portY', 'portZ'] },
    { text: 'The pedal: shaft length and axle, beater head size, swing and footboard — drawn as an ILLUSTRATIVE envelope.', dims: ['beaterLen', 'beaterHeadR', 'beaterSwingDeg'] },
    { text: 'The tension-rod positions: is a rod at bottom center? (The count — 10 per head — is confirmed.)', dims: ['rodPhaseDeg'] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
    { text: 'Head excursion and every keep-out clearance — ILLUSTRATIVE values for the owner to approve.', dims: ['kick.batter', 'kick.reso', 'kick.resoPorted', 'kick.pillow'] },
  ],
  // Page 4's two monitors (review M2/M7): fixed where a stage puts them; the
  // learner aims the MIC. Positions are ILLUSTRATIVE (no source gives them).
  live: {
    wedges: [
      {
        id: 'downstage',
        label: 'a floor wedge for another player, downstage of the drums, facing upstage',
        short: 'DOWNSTAGE',
        p: { x: L + 900, y: KICK_DIMS.yFloor.mm, z: -450 },
        lift: 150,
        faces: { x: -1, y: 0, z: 0 },
        note: 'It sits on the audience side of the kick, where an outside mic’s rear faces it, so a pattern’s null can help here.',
        prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
      },
      {
        id: 'fill',
        label: 'the drummer’s own fill monitor, on the floor beside the throne',
        short: 'DRUM FILL',
        p: { x: KIT_FILL.x, y: KICK_DIMS.yFloor.mm, z: KIT_FILL.z },
        lift: 150,
        faces: KIT_FILL.faces,
        note: 'It sits on the drummer’s side, in FRONT of a kick mic aimed at the drum: no pattern null reaches it. The drum itself — shell and heads — is what shields a mic from it.',
        prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
      },
    ],
  },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every drum, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: a 22 × 18 in kick, mic patterns and the two-mic comb filter as textbook shapes, and head motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the drummer stopped.',
  // The pages' kick words (moved verbatim from the shared pages, 2026-10-04).
  copy: KICK_COPY,
};
