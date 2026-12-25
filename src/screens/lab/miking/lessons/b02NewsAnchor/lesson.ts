/**
 * B02 NEWS ANCHORS AND SEATED INTERVIEWS — the lesson's pages as DATA
 * (blueprint §7). The words come from the owner's lesson (docs/labs/miking/
 * source_text/B02-News-Anchors-and-Seated-Interviews-Miking-Technique.txt,
 * cited "L<n>" in COMMENTS only) with the fixes logged in docs/labs/miking/
 * CORRECTIONS_LOG.md ("L7G2") applied — the institutional wording (B-INST:
 * L2, L42, L43) and no links to unbuilt lessons (B-XLINK: L88's lesson list;
 * the headset idea of L11 is said in words). The lav distance is the D-LAV1
 * union band (one device's 25 cm, the sternum trial).
 *
 * An anchor and a guest seated at a desk, the SHOT as the variant (CLOSE /
 * TWO-SHOT / PUBLIC), on the shared seated talker, the desk and its
 * reflection (group 1), the camera frame, the fixed boom and the body-worn
 * mount points (group 2). Safety exact, in plain words: consent and
 * wardrobe, skin-safe adhesive only on skin, no bodypack lav into 48 V
 * phantom except through its adapter, overhead boom stands set up and secured
 * by trained crew before anyone sits beneath, never provoke feedback.
 * OWNER RULING 2026-10-04 — learner-facing presentation: suggested starting
 * points, never dogma; no source, brand or model in learner text; no badges.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, clearReason, docReason, hearingDiag, polarityDelay, type Words } from '../shared/bowed/bowedItems.ts';
import { LOUD_VOICE, removeDelayVoice } from '../shared/broadcast/sportItems.ts';
import { hollowVoiceSymptom, personMeet, voiceRatingCheck } from '../shared/broadcast/voiceItems.ts';
import { SEATED_FLOOR } from '../shared/broadcast/talkerPose.ts';
import { B02_MODEL, PA_C } from './geometry.ts';
import { B02_ZONES } from './model.ts';
import { B02_COPY } from './copy.ts';

const W: Words = { noun: 'anchor', player: 'anchor', moving: 'the head, the hands and the papers' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the anchor and the desk',
    goal: 'Get to know a seated anchor and a guest on camera — where the voice leaves, the chest where a lav (a small clip-on mic) goes, the desk under the mouth, the camera and its frame — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The voice leaves through the mouth; the desk, the turns of the head, the guest and the camera’s frame decide what else a mic hears and where it may go.',
  },
  sound: {
    title: 'Where the voice comes from',
    goal: 'See where speech leaves the anchor, how turning the head and looking down to read affect a lav, a boom and a desk mic, how the frame sets the boom’s distance, how the desk sends a later copy of the voice, and what a second open lav hears.',
    credit: { scenarios: ['b2.snd.1', 'b2.snd.2', 'b2.snd.3'], note: 'Answer the three checks.' },
    takeaway: 'Every mic here stays put while the mouth turns. The frame sets how close a boom may come; a raised desk mic also hears the voice bounce off the desk; each open lav hears the other voice later. These are tendencies, and every set is different.',
  },
  setting: {
    title: 'Before any mic',
    goal: 'Know where each mic’s signal goes — the program, the recorder, the earpiece, a public PA — and what to settle first: the shot and the moves, consent and wardrobe, safe rigging and power, and a live check without feedback.',
    credit: { scenarios: ['b2.set.1', 'b2.set.2', 'b2.set.3', 'b2.set.4'], note: 'Answer the four checks.' },
    takeaway: 'Ask for the widest frame, ask the person and wardrobe first, have trained crew set up and secure an overhead boom stand, give each speaker their own channel, keep one mic on air per voice, and bring live mics up to their working level only.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose an anchor’s mic by the shot, the movement and where the signal goes: a visible or hidden lav, a boom outside the frame, a gooseneck or a boundary mic on the desk.',
    credit: { scenarios: ['b2.mic.1', 'b2.mic.2', 'b2.mic.3', 'b2.mic.4', 'b2.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A centered lav is a reliable place to start; hide it only after the visible place works; a boom avoids the clothes but must stay outside the frame; a desk mic avoids the clothes but picks up the papers and the desk’s bounce.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — a lav on the anchor’s sternum — then try a hidden lav, a boom outside the frame and a desk mic, and see what changes.',
    credit: { scenarios: ['b2.place.1', 'b2.place.2', 'b2.place.3', 'b2.rec.2'], interactive: 'twoZones', note: 'Rest the mic in each of two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, measured from the lips — not a rule. Where the mic is, its distance and its angle off the mouth are separate controls; consent, the picture and the clothes come first.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim a desk gooseneck so its rejection faces a public interview’s PA — and know why a news set and a public interview call for different checks.',
    credit: { scenarios: ['b2.ctx.1', 'b2.ctx.2', 'b2.ctx.studio', 'b2.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the gooseneck (or change its pattern) until the PA sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A news set usually does not put the anchor through a PA; a public interview can, and then every open mic hears the PA. Use closer mics, keep as few open as you can, and aim each mic’s rejection at the loudspeaker.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a boom and a lav summed on the anchor can sound hollow, how the difference in arrival time decides which frequencies cancel (the comb notches), and why one mic is chosen for the program.',
    credit: { scenarios: ['b2.two.1', 'b2.two.2', 'b2.two.3', 'b2.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'The lav hears the voice first and the boom hears it later, so some frequencies cancel when the two are summed. Use the intended channel, and keep a tested fallback on its own track; flipping polarity turns the signal upside down, but it never removes a delay.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — the clothes, the cable, the turn, the desk and its papers, the frame, the open mics, the route — before reaching for EQ or noise reduction.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up an anchor’s mic in the right order, choose and justify a setup for a recorded interview and a public one, and say what would justify a second mic.',
    credit: { scenarios: ['b2.prac.order', 'b2.prac.gain', 'b2.prac.setup1', 'b2.prac.setup2', 'b2.prac.3', 'b2.mix.1', 'b2.mix.2', 'b2.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The placement sheet is optional — it needs a real set.' },
    takeaway: 'To pass, get consent, choose a centered place measured from the lips, give each speaker a channel, keep one mic on air per voice, and test a fallback. Choosing by brand, hiding a mic for its own sake or going for a “hotter” signal does not pass. More than one setup can pass.',
  },
};
/** MEET IT in person words (review 2026-10-08, L7G2-18 / L7G3-17): the engine's goal calls the subject "it". */
pages.meet = personMeet(pages, 'the anchor and the guest');

/*
 * THE CHECKS. Lesson lines in comments only: b2.snd.* L6–L7, L29–L31 ·
 * b2.set.* L9, L12, L15, L34 · b2.mic.* L8–L13, L23–L27 · b2.place.* L8–L13,
 * L15 · b2.ctx.* L34 · b2.two.* L17, L33 · b2.prac.* / b2.mix.* L36–L42.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'b2.snd.1',
    page: 'sound',
    prompt: 'The anchor turns from the camera to the guest. What happens at the lav?',
    options: ['It stays put; the mouth turns away from it', 'It turns with the anchor’s head toward the guest', 'It comes closer to the mouth as the head turns'],
    correct: 'It stays put; the mouth turns away from it',
    explain: 'A lav is on the chest. The head turns about its center, so the mouth moves off the lav’s line — with a centered lav, a turn to either side changes the sound in the same way.',
    why: {
      'It turns with the anchor’s head toward the guest': 'Only a head-worn mic, like a headset, turns with the head. A chest lav moves with the chest.',
      'It comes closer to the mouth as the head turns': 'The mouth swings sideways, away from the middle of the chest.',
    },
  },
  {
    id: 'b2.snd.2',
    page: 'sound',
    prompt: 'A raised gooseneck mic stands over a hard desk. What does the desk add to the sound?',
    options: ['A later copy that cancels some frequencies', 'More low end, because the desk resonates', 'Nothing, since the desk is below the mouth'],
    correct: 'A later copy that cancels some frequencies',
    explain: 'The voice reaches the mic directly and, a little later, off the desk. When the two add up, some frequencies cancel. With the mic nearer the mouth and higher off the desk, the copy is later and weaker.',
    why: {
      'More low end, because the desk resonates': 'The main effect is the reflection’s later copy, not a resonance.',
      'Nothing, since the desk is below the mouth': 'A hard desk reflects the voice up into a raised mic.',
    },
  },
  {
    id: 'b2.snd.3',
    page: 'sound',
    prompt: 'The anchor’s and the guest’s lavs are both open. What does the anchor’s lav hear?',
    options: ['The guest too, later and quieter', 'Only the anchor, since it is omni', 'The guest louder than the anchor'],
    correct: 'The guest too, later and quieter',
    explain: 'An omni lav hears all around. The guest is farther away: their voice arrives quieter and later. When that copy is mixed with the guest’s own lav, some frequencies cancel (this is called comb filtering).',
    why: {
      'Only the anchor, since it is omni': 'An omni hears from every side — the guest included.',
      'The guest louder than the anchor': 'The anchor is much closer to their own lav.',
    },
  },
  voiceRatingCheck('b2.set.1', 'the anchor'),
  {
    id: 'b2.set.2',
    page: 'setting',
    prompt: 'Wardrobe is busy; the anchor’s blouse needs a small cut to hide the lav. What then?',
    options: ['Wait for wardrobe and the anchor to agree', 'Cut it carefully; it is only a small slit', 'Tape the lav to the skin under the blouse'],
    correct: 'Wait for wardrobe and the anchor to agree',
    explain: 'Never cut, pierce or tape into clothes without wardrobe’s approval and the anchor’s agreement. Use a visible lav meanwhile.',
    why: {
      'Cut it carefully; it is only a small slit': 'Any change to a garment needs wardrobe’s and the wearer’s agreement.',
      'Tape the lav to the skin under the blouse': 'Taping to skin needs the wearer’s agreement and an adhesive made for skin.',
    },
  },
  {
    id: 'b2.set.3',
    page: 'setting',
    prompt: 'A fixed boom will hang above the guest’s seat. When may the guest sit?',
    options: ['When trained crew have set it up and secured it', 'Once the boom is roughly in its place above them', 'As soon as the mic is plugged in and working'],
    correct: 'When trained crew have set it up and secured it',
    explain: 'An overhead boom stand is set up and secured by trained crew before anyone sits beneath it — the stand, the arm, the clamp and the cable.',
    why: {
      'Once the boom is roughly in its place above them': 'Roughly placed is not secured. Wait for the crew.',
      'As soon as the mic is plugged in and working': 'A plugged-in mic says nothing about the rigging.',
    },
  },
  {
    id: 'b2.set.4',
    page: 'setting',
    prompt: 'The anchor’s lav carries the program. Where does the boom’s signal go as a fallback?',
    options: ['Its own track, ready to switch to', 'Summed into the program, a bit lower', 'Into the earpiece, as a check'],
    correct: 'Its own track, ready to switch to',
    explain: 'A fallback is a second, checked mic on its own track with a clear cue to switch. If it is summed with the lav, some frequencies cancel.',
    why: {
      'Summed into the program, a bit lower': 'Lower or not, it is a second open mic on one voice.',
      'Into the earpiece, as a check': 'The earpiece carries cues and the program, not a spare mic.',
    },
  },
  {
    id: 'b2.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Why does a centered lav suit an anchor who turns both ways?',
    options: ['Left and right turns sound alike', 'It turns with the head as it moves', 'The center is the closest place to the mouth'],
    correct: 'Left and right turns sound alike',
    explain: 'With the lav on the middle line of the chest, a turn to either side moves the mouth away from it by the same amount, so neither side is quieter.',
    why: {
      'It turns with the head as it moves': 'A lav stays on the chest; only a headset turns.',
      'The center is the closest place to the mouth': 'A collar or neckline is closer. We center the lav so that turns to either side sound alike.',
    },
  },
  {
    id: 'b2.mic.1',
    page: 'microphone',
    prompt: 'When should a lav be hidden rather than visible?',
    options: ['When the shot needs it, after testing a visible lav', 'Hidden first, since it looks better on camera', 'Not at all — a hidden lav is unusable'],
    correct: 'When the shot needs it, after testing a visible lav',
    explain: 'Conceal only after the visible position works, and compare: cloth over a capsule can dull the sound and add rubbing noise. Keep the visible lav or a boom ready.',
    why: {
      'Hidden first, since it looks better on camera': 'Hiding it first skips the check that the place works at all.',
      'Not at all — a hidden lav is unusable': 'A hidden lav can work, with a mount made for that model and a careful test.',
    },
  },
  {
    id: 'b2.mic.2',
    page: 'microphone',
    prompt: 'What makes a boundary mic different from a lav taped flat to the desk?',
    options: ['Its element is built to sit at the surface', 'Its capsule is far larger than a lav’s', 'It faces up toward the anchor’s mouth'],
    correct: 'Its element is built to sit at the surface',
    explain: 'A purpose-built boundary mic places its element right at the surface, with an opening made for that position; a lav taped down is not the same mic.',
    why: {
      'Its capsule is far larger than a lav’s': 'Size is not the point: a boundary mic is designed for the surface; a lav is not.',
      'It faces up toward the anchor’s mouth': 'A taped lav can face up too. The way it faces does not make it a boundary mic.',
    },
  },
  {
    id: 'b2.mic.3',
    page: 'microphone',
    prompt: 'What problem can a lav have that a boom outside the frame avoids?',
    options: ['Noise from the clothes', 'The need to aim it at the mouth', 'The room and its reflections'],
    correct: 'Noise from the clothes',
    explain: 'A boom hears no jacket, tie or cable — but it must stay outside every frame, and it hears more of the room.',
    why: {
      'The need to aim it at the mouth': 'A boom must be aimed at the mouth; an omni lav’s aim matters little.',
      'The room and its reflections': 'A boom farther away hears more of the room, not less.',
    },
  },
  {
    id: 'b2.mic.4',
    page: 'microphone',
    prompt: 'The anchor sounds distant on the boom’s shotgun. What brings the voice closer?',
    options: ['Moving the boom nearer, to the frame’s edge', 'A longer tube, which reaches farther', 'Aiming the tube more precisely at the mouth'],
    correct: 'Moving the boom nearer, to the frame’s edge',
    explain: 'A directional pattern cannot fully make up for distance: a mic farther away hears more of the room compared with the voice. Bring the boom as close as the frame allows.',
    why: {
      'A longer tube, which reaches farther': 'The tube narrows its pickup in the highs; it does not reach farther.',
      'Aiming the tube more precisely at the mouth': 'Aim keeps it on the voice; it does not shorten the distance.',
    },
  },
  {
    id: 'b2.place.1',
    page: 'placement',
    prompt: 'A lav starting point says “12–25 cm”. Measured from where?',
    options: ['The lips, to the capsule’s front', 'The desk top, to the clip on the shirt', 'The collar, to the pack on the belt'],
    correct: 'The lips, to the capsule’s front',
    explain: 'The voice leaves at the mouth, so every distance here starts at the lips and ends at the capsule.',
    why: {
      'The desk top, to the clip on the shirt': 'The desk is not where the voice leaves; measure from the lips.',
      'The collar, to the pack on the belt': 'The pack transmits; the capsule hears. Measure lips to capsule.',
    },
  },
  {
    id: 'b2.place.2',
    page: 'placement',
    prompt: 'The camera goes to a two-shot. What happens to the boom’s place?',
    options: ['It moves farther away', 'It can come closer now', 'Nothing — the frame did not change'],
    correct: 'It moves farther away',
    explain: 'The wider frame’s top is higher: the boom stays just outside it, farther from the mouth, so it hears more of the room compared with the voice.',
    why: {
      'It can come closer now': 'A wider picture leaves less space for the boom, not more.',
      'Nothing — the frame did not change': 'The two-shot is a wider frame: its edges moved out.',
    },
  },
  {
    id: 'b2.place.3',
    page: 'placement',
    prompt: 'Where is a good first place for the capsule of a desk gooseneck?',
    options: ['Raised toward the mouth, a little below it', 'Low over the desk, aimed at the chest', 'Level with the eyes, aimed at the forehead'],
    correct: 'Raised toward the mouth, a little below it',
    explain: 'When raised, the capsule is closer to the mouth and away from the papers, the hands and the desk’s bounce. A place a little below mouth level keeps it out of the eyeline and the breath.',
    why: {
      'Low over the desk, aimed at the chest': 'Low over the desk hears the bounce and the papers; the chest is not where the voice leaves.',
      'Level with the eyes, aimed at the forehead': 'Aim at the mouth, and keep out of the eyeline.',
    },
  },
  {
    id: 'b2.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Why can a raised desk mic sound hollow?',
    options: ['The desk sends a later copy of the voice', 'The desk soaks up the voice’s high end', 'The anchor talks more quietly when it is near'],
    correct: 'The desk sends a later copy of the voice',
    explain: 'The direct voice and its later copy off the desk add up: some frequencies cancel. A boundary mic on the desk hears the two arrive together.',
    why: {
      'The desk soaks up the voice’s high end': 'A hard desk reflects; the problem is the later copy.',
      'The anchor talks more quietly when it is near': 'The anchor’s voice does not change; the reflection does the coloring.',
    },
  },
  {
    id: 'b2.ctx.1',
    page: 'context',
    prompt: 'A public interview uses a PA. What is a good first step for the desk mics?',
    options: ['Close mics, few of them open, rejection toward the PA', 'Each mic left open so that nothing is missed', 'The boundary turned up to cover the whole desk'],
    correct: 'Close mics, few of them open, rejection toward the PA',
    explain: 'Every open mic hears the PA. Close mics pick up more of the voice and less of the PA; fewer open mics leave more margin before feedback; aim each pattern’s rejection at the loudspeaker.',
    why: {
      'Each mic left open so that nothing is missed': 'Each open mic lowers the margin before feedback.',
      'The boundary turned up to cover the whole desk': 'A distant boundary hears the PA and the room; more gain brings feedback closer.',
    },
  },
  {
    id: 'b2.ctx.2',
    page: 'context',
    prompt: 'Where should the PA sit so that a supercardioid gooseneck rejects it most?',
    options: ['Off to the rear, near 125° from the front', 'Directly in front of the gooseneck’s capsule', 'At its side, square to its front at 90°'],
    correct: 'Off to the rear, near 125° from the front',
    explain: 'A supercardioid rejects most about 125° off its front, and a small rear lobe still picks up some sound straight behind the mic. Check your mic’s actual pattern before you aim it, and remember that a real null is not as deep as the drawing shows.',
    why: {
      'Directly in front of the gooseneck’s capsule': 'In front is its pickup, not its rejection.',
      'At its side, square to its front at 90°': 'At 90° it is already about 9 dB down; the deepest dip lies farther around.',
    },
  },
  {
    id: 'b2.ctx.studio',
    page: 'context',
    prompt: 'A recorded news interview, no loudspeakers, a two-shot. What is a fair first setup?',
    options: ['A lav each, on separate channels', 'One boundary between them for both', 'The camera’s mic for both voices'],
    correct: 'A lav each, on separate channels',
    explain: 'With no PA, a centered lav for each person, on its own labeled channel, lets you control each voice’s level and where it goes; a boom outside the frame can carry the program with the lavs as fallbacks.',
    why: {
      'One boundary between them for both': 'It is shared and far from both mouths, so you get less control and more of the room and the papers.',
      'The camera’s mic for both voices': 'That mic is as far away as the camera, so the room comes up with the voices.',
    },
  },
  {
    id: 'b2.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · The anchor looks down to read. Which mic stays the same distance from the mouth?',
    options: ['None of these — the mouth moves', 'The fixed boom above the camera’s frame', 'The gooseneck on the desk'],
    correct: 'None of these — the mouth moves',
    explain: 'A lav, a boom and a desk mic all stay where they are while the head tips: each one’s distance and angle change. Only a head-worn mic, like a headset, moves with the head.',
    why: {
      'The fixed boom above the camera’s frame': 'It is fixed: the mouth tips away from it.',
      'The gooseneck on the desk': 'It stays on the desk: the mouth tips toward or away from it.',
    },
  },
  {
    id: 'b2.two.1',
    page: 'twoMic',
    prompt: 'The boom and the lav summed on the anchor sound hollow. Why?',
    options: ['The voice reaches the lav first, the boom later', 'The boom reverses the voice’s polarity', 'The lav is louder, so it simply cancels the boom'],
    correct: 'The voice reaches the lav first, the boom later',
    explain: 'The same voice reaches the two mics at different times. When the mics are summed, some frequencies are out of step and cancel. This is called comb filtering.',
    why: {
      'The boom reverses the voice’s polarity': 'Distance delays a sound; it does not flip its polarity.',
      'The lav is louder, so it simply cancels the boom': 'A level difference changes how deep the notches are; the delay makes them.',
    },
  },
  polarityDelay('b2.two.2'),
  {
    id: 'b2.two.3',
    page: 'twoMic',
    prompt: 'The guest is listening for a while. What do you do with their lav channel?',
    options: ['Muted until they speak, as the format allows', 'Left open all the time, for the room’s sound', 'Turned up a little so that they are ready'],
    correct: 'Muted until they speak, as the format allows',
    explain: 'An unused open lav only adds the room, the guest’s papers and a late copy of the anchor’s voice. Mute it; check that a soft first word is not lost.',
    why: {
      'Left open all the time, for the room’s sound': 'The open lav adds a late copy of the anchor and the noise of the papers, not a useful room sound.',
      'Turned up a little so that they are ready': 'More gain on an unused mic adds bleed and noise.',
    },
  },
  {
    id: 'b2.two.4',
    page: 'twoMic',
    prompt: 'Two unchecked mics on the anchor, both open in the program. Is that a backup?',
    options: ['No — a backup is checked on its own', 'Yes — two mics are safer than one', 'It is, if both are the same model'],
    correct: 'No — a backup is checked on its own',
    explain: 'A fallback is a second mic checked on its own track, with a clear cue for switching. Two unchecked mics are not a backup — and with both open, they comb.',
    why: {
      'Yes — two mics are safer than one': 'Unchecked, both may fail — and open together on one voice, they comb.',
      'It is, if both are the same model': 'A matching model can fail the same way; unchecked, it proves nothing.',
    },
  },
  {
    id: 'b2.prac.gain',
    page: 'practice',
    prompt: 'The anchor’s emphatic line clips the lav’s transmitter. What do you do?',
    options: ['Lower the transmitter’s gain and check again', 'Pull the channel fader down at the mixer', 'Ask the anchor to read more quietly'],
    correct: 'Lower the transmitter’s gain and check again',
    explain: 'Set gain on normal and emphatic speech, with headroom at the transmitter and every stage after. A lower fader does not undo clipping before it.',
    why: {
      'Pull the channel fader down at the mixer': 'The clip is at the transmitter: the fader only makes it quieter.',
      'Ask the anchor to read more quietly': 'Set gain for how they really read.',
    },
  },
  {
    id: 'b2.prac.3',
    page: 'practice',
    prompt: 'What would justify a second mic on the anchor?',
    options: ['A tested fallback, on its own track', 'A fuller voice from two mics summed', 'More level than one mic gives'],
    correct: 'A tested fallback, on its own track',
    explain: 'You might use a boom for the program with the lav as its fallback, or the reverse. Give each its own track, and switch with a clear cue. When the two are summed, some frequencies cancel.',
    why: {
      'A fuller voice from two mics summed': 'Two copies of one voice usually sound hollower.',
      'More level than one mic gives': 'Level comes from gain and closeness, not another mic.',
    },
  },
  {
    id: 'b2.mix.1',
    page: 'practice',
    prompt: 'You hear rustling every time the anchor turns a page. What would you try first?',
    options: ['Check the jacket near the lav and where the papers are', 'Cut the high end hard on the anchor’s channel later', 'Ask the anchor to stop turning the pages'],
    correct: 'Check the jacket near the lav and where the papers are',
    explain: 'Find the contact: a lapel brushing the capsule, the cable on a seam, papers near a desk mic. Fix the place before any EQ or denoising.',
    why: {
      'Cut the high end hard on the anchor’s channel later': 'A cut dulls the voice and still leaves some of the rustle.',
      'Ask the anchor to stop turning the pages': 'The script is part of the program; fix the mic’s place.',
    },
  },
  {
    id: 'b2.mix.2',
    page: 'practice',
    prompt: 'The boom shows in the top of the two-shot. What would you try first?',
    options: ['Raise it just outside the wider frame', 'Ask the camera to keep the close shot', 'Swap it for a longer shotgun higher up'],
    correct: 'Raise it just outside the wider frame',
    explain: 'The top of the two-shot’s frame is higher: the boom goes just outside it — farther from the mouth. Check the widest frame before every take.',
    why: {
      'Ask the camera to keep the close shot': 'The shot is the program’s decision; the boom works around it.',
      'Swap it for a longer shotgun higher up': 'A longer tube does not bring the voice closer.',
    },
  },
  removeDelayVoice('b2.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'b2.sym.rub',
    observation: 'Brushing and scratching on the anchor’s lav',
    firstChecks: 'Is the jacket, a tie, hair, jewelry or the earpiece cable touching the capsule? Is the cable on a moving seam?',
    options: ['Clear the capsule; move it or reroute the cable', 'Add noise reduction to the anchor’s channel later on', 'Clip the lav lower down, under the tie'],
    correct: 'Clear the capsule; move it or reroute the cable',
    explain: 'Brushing is contact. Keep the cloth clear of the capsule, keep the cable off moving seams and secure it in more than one place — before any EQ or denoising.',
    why: {
      'Add noise reduction to the anchor’s channel later on': 'Processing cannot cleanly remove a rub mixed with the voice.',
      'Clip the lav lower down, under the tie': 'Lower and under the tie means more cloth, not less.',
    },
  },
  {
    id: 'b2.sym.turn',
    observation: 'The anchor sounds duller when turned to the guest',
    firstChecks: 'Is the lav off to the far side? Is a fixed boom or a desk mic aimed where the anchor faced the camera?',
    options: ['Center the lav; re-aim the fixed mic for the turns', 'Turn the anchor’s channel up a little for the turns', 'Ask the anchor to face the camera to talk'],
    correct: 'Center the lav; re-aim the fixed mic for the turns',
    explain: 'Each mic here stays put while the mouth turns. A centered lav hears turns to either side the same way. Aim a boom or a desk mic for the real turns, or the mouth will turn away from it.',
    why: {
      'Turn the anchor’s channel up a little for the turns': 'Gain raises the room with the voice and does not follow the turn.',
      'Ask the anchor to face the camera to talk': 'The interview needs them to turn; place the mics for it.',
    },
  },
  {
    id: 'b2.sym.hollowdesk',
    observation: 'A low desk mic sounds hollow',
    firstChecks: 'How low is it over the hard desk? Are papers or a laptop between? Is the capsule raised toward the mouth?',
    options: ['Raise it toward the mouth, off the desk', 'Boost the treble to bring back the clarity', 'Lay a second mic flat on the desk beside it'],
    correct: 'Raise it toward the mouth, off the desk',
    explain: 'When the mic is low over a hard desk, the bounce arrives soon and strong. When the mic is raised toward the mouth, the bounce is later and weaker; a purpose-built boundary mic on the desk is another answer.',
    why: {
      'Boost the treble to bring back the clarity': 'EQ cannot fill the canceled frequencies.',
      'Lay a second mic flat on the desk beside it': 'Two mics on one voice cause comb filtering when they are summed.',
    },
  },
  {
    id: 'b2.sym.inshot',
    observation: 'The boom appears in the top of the wide shot',
    firstChecks: 'Which frame is widest? Did the camera reframe? Is the arm at the height marked for the widest shot?',
    options: ['Recheck the widest frame; raise the boom above it', 'Ask the camera to stay in the close shot', 'Lower the boom so it hears the anchor better'],
    correct: 'Recheck the widest frame; raise the boom above it',
    explain: 'Check the widest active frame before each take, including reframes and the second camera. Keep the arm and its shadow out of every one.',
    why: {
      'Ask the camera to stay in the close shot': 'The picture is the program’s decision; the boom works around it.',
      'Lower the boom so it hears the anchor better': 'Lower puts it farther into the shot.',
    },
  },
  {
    id: 'b2.sym.feedback',
    observation: 'Public interview: the PA rings when the guest leans back',
    firstChecks: 'Lower the level at once. Is the guest now far from their mic? Too many open mics? Where does the PA sit in the mic’s pattern?',
    options: ['Lower the level, then fix the distance and mute unused mics', 'Turn the guest’s mic up so the voice stays over the ringing', 'Swap the gooseneck for an omni nearer the PA'],
    correct: 'Lower the level, then fix the distance and mute unused mics',
    explain: 'Pull the level down first, then bring the mic back to the mouth, close unused mics and put the PA in the pattern’s rejection — with the responsible operator. Avoid uncontrolled feedback.',
    why: {
      'Turn the guest’s mic up so the voice stays over the ringing': 'More gain makes the feedback worse.',
      'Swap the gooseneck for an omni nearer the PA': 'An omni hears all around, so nearer the PA it picks up even more of the PA’s sound.',
    },
  },
  hollowVoiceSymptom('b2.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'b2.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of setting up an anchor’s mics in the order you would do them.',
    steps: [
      { text: 'Ask about the shot, the moves, the turns and the signal’s route', early: 'Start with the program and the picture, before any equipment.' },
      { text: 'Get the anchor’s and wardrobe’s OK; check the mic and its adapter', early: 'The person’s agreement and the right adapter come before fitting.' },
      { text: 'Fit a visible, centered lav; loop and secure its cable', early: 'Fit the mic once you have agreement and the right adapter.' },
      { text: 'Set gain on normal and emphatic speech, with headroom', early: 'Gain comes once the mic is fitted.' },
      { text: 'Rehearse turns to the camera, the guest and the script', early: 'Check the movement once the level is set.' },
      { text: 'Add a tested fallback — a boom or desk mic — on its own track', early: 'Add the fallback after the main mic works.' },
      { text: 'Trace every route; for a live show, raise mics to working level only', early: 'Routing and the live check come last.' },
    ],
    explain: 'A sensible order. Hide a lav only after the visible place works. Have trained crew set up and secure an overhead boom stand. At a live show, leave any ring-out (making the system ring on purpose to find and cut its feedback notes) to the system’s operator.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'b2.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A recorded seated interview in a quiet studio: an anchor and a guest, a two-shot, no loudspeakers.',
    setups: [
      { id: 'a', label: 'A centered lav on each, on separate labeled channels', ok: true, power: 'pack', feedback: 'A suggested start — check the turns, the clothes, and how the program sounds when both people talk at once.' },
      { id: 'b', label: 'A boom just outside the frame for each voice, the lavs as fallbacks', ok: true, power: 'phantom', feedback: 'A suggested start — check the widest frame and keep each fallback on its own track.' },
      { id: 'c', label: 'One boundary on the desk between them for both', ok: false, power: 'phantom', feedback: 'It is shared and far from both mouths, so you get less control and more of the room and the papers.' },
      { id: 'd', label: 'The camera’s mic only, its gain turned up', ok: false, power: 'phantom', feedback: 'That mic is as far away as the camera, so the room comes up with the voices.' },
      { id: 'e', label: 'Both lavs hidden before a visible lav is tested', ok: false, power: 'pack', feedback: 'Conceal only after the visible place works, and compare.' },
    ],
    reasons: [docReason('the lips'), clearReason('loose clothing and the papers, and any boom stays out of the frame'), { id: 'r.channels', label: 'Each speaker on their own labeled channel, checked alone, then with both talking', role: 'required', feedback: 'Say how the two voices are kept apart.' }, { id: 'r.hidden', label: 'A hidden lav sounds the same as a visible one', role: 'wrong', feedback: 'Cloth over a capsule can dull the sound and add rubbing noise, so compare the two.' }, BRAND_REASON('news set'), LOUD_VOICE],
    explain: 'More than one setup passes. What counts is the reasoning: a starting point measured from the lips, clear of loose clothing, with any boom out of the frame, a channel for each speaker — and no claim that a hidden lav sounds the same.',
  },
  {
    id: 'b2.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A public interview: an anchor and a guest at a desk, an audience and a PA, a broadcast program.',
    setups: [
      { id: 'a', label: 'A centered lav each, as few open as possible, the PA checked with the operator', ok: true, power: 'pack', feedback: 'A suggested start — check the margin before feedback at a safe level.' },
      { id: 'b', label: 'A gooseneck each, raised, its rejection toward the PA', ok: true, power: 'phantom', feedback: 'A suggested start — check the actual pattern against the PA’s place.' },
      { id: 'c', label: 'Every mic on the desk left open in case', ok: false, power: 'phantom', feedback: 'Each open mic hears the PA: less margin before feedback.' },
      { id: 'd', label: 'The boom and the lav both in the program', ok: false, power: 'phantom', feedback: 'Two summed mics on one voice cause comb filtering. Choose one.' },
      { id: 'e', label: 'Raise the mics until the PA rings, then back off', ok: false, power: 'phantom', feedback: 'Ringing out is the system operator’s job. Bring each mic to its working level only.' },
    ],
    reasons: [docReason('the lips'), clearReason('the talkers’ movements and the papers, and they suit the shot'), { id: 'r.one', label: 'One mic on air per voice; the fewest mics open', role: 'required', feedback: 'Say how you keep only the needed mics open.' }, { id: 'r.op', label: 'The PA level and the mics checked with the operator', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON('news set'), { id: 'r.loudest', label: 'Turn the mics up until the voices beat the PA', role: 'wrong', feedback: 'More gain brings feedback closer.' }],
    explain: 'Two setups pass. What counts is the reasoning: close mics measured from the lips, one on air per voice, as few open as possible, each directional mic’s rejection toward the PA, the PA checked with the operator — and no feedback caused on purpose.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: the anchor turns to the guest. Which mic stays the same distance from the mouth?', options: ['The lav', 'The fixed boom', 'None of them'], after: 'Now go EVENT by EVENT (or PLAY ONCE), then turn the head, switch the shot, try the desk and open both lavs.' },
  microphone: { prompt: 'Before you choose: which mic has no clothing touching it?', options: ['A visible lav', 'A boom outside the frame', 'A hidden lav'], after: 'Now choose each TYPE and see where it starts.' },
  placement: { prompt: 'Predict: you hide the lav under one layer of the shirt. What changes?', options: ['The sound may be duller, with rubbing', 'Nothing at all', 'It depends on the shirt'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The PA is at the stage’s front corner. Where does a supercardioid gooseneck reject sound best?', options: ['Straight in front', 'Off to the rear, about 125°', 'At its side'], after: 'Now turn or tilt the gooseneck with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the lav’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'sound',
    prompt: 'The anchor looks down at the script. What happens at the lav on the chest?',
    options: ['The mouth tips down; the lav stays put', 'The lav tips down with the head, still aimed', 'Nothing: the lav is fixed to the shirt'],
    correct: 'The mouth tips down; the lav stays put',
    explain: 'The lav moves with the chest. As the head tips, the mouth and its axis move: the distance and the angle change.',
    why: {
      'The lav tips down with the head, still aimed': 'Only a head-worn mic, like a headset, moves with the head.',
      'Nothing: the lav is fixed to the shirt': 'The lav is fixed — the mouth is not.',
    },
  },
  {
    id: 'q.2',
    covers: 'sound',
    prompt: 'The camera widens to a two-shot. Where does the boom go?',
    options: ['Farther away, out of the wider frame', 'Closer, as the anchor looks smaller', 'Exactly where it was before'],
    correct: 'Farther away, out of the wider frame',
    explain: 'The wider frame’s top is higher: the boom stays just outside it, farther from the mouth.',
    why: {
      'Closer, as the anchor looks smaller': 'The anchor only looks smaller; the frame’s edge moved out.',
      'Exactly where it was before': 'That spot is now inside the picture.',
    },
  },
  {
    id: 'q.3',
    covers: 'setting',
    critical: true,
    prompt: 'Before clipping a lav to the guest, what comes first?',
    options: ['Their agreement, and wardrobe’s approval', 'The camera’s shot first, and then the lav itself', 'A test of the radio from the control room'],
    correct: 'Their agreement, and wardrobe’s approval',
    explain: 'A mic goes on a person only with their agreement; wardrobe approves any change to the clothes; the wearer can take it off at any time.',
    why: {
      'The camera’s shot first, and then the lav itself': 'The shot matters, but the person comes first.',
      'A test of the radio from the control room': 'The radio check comes later, once the guest has agreed and the mic is fitted.',
    },
  },
  {
    id: 'q.4',
    covers: 'setting',
    critical: true,
    prompt: 'A fixed boom over the guest’s seat. When may the guest sit down?',
    options: ['Once trained crew have secured it', 'As soon as the boom looks steady to you', 'Once its cable has been taped down'],
    correct: 'Once trained crew have secured it',
    explain: 'An overhead boom stand is set up and secured by trained crew before anyone sits beneath it.',
    why: {
      'As soon as the boom looks steady to you': 'Looking steady is not the same as secured.',
      'Once its cable has been taped down': 'The cable is one part; the stand, the arm and the clamp need the crew.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    prompt: 'The boom and the lav both hear the anchor. The program gets…',
    options: ['One; the other on its own track', 'Both, summed at an even level', 'The lav, with the boom tucked under it'],
    correct: 'One; the other on its own track',
    explain: 'Summed live as they are, the two mics cause comb filtering, because the voice reaches them at different times. Choose the intended channel and keep the other as the tested fallback.',
    why: {
      'Both, summed at an even level': 'Even levels make the deepest comb.',
      'The lav, with the boom tucked under it': 'Even tucked under, the boom is a second open mic on the same voice, so some frequencies still cancel, just less deeply.',
    },
  },
  hearingDiag('q.6', W),
];

const wedges: Wedge[] = [
  {
    id: 'pa',
    label: 'the PA loudspeaker at the stage’s front corner, on the anchor’s left',
    short: 'PA',
    p: { x: PA_C.x, y: SEATED_FLOOR, z: PA_C.z },
    lift: SEATED_FLOOR - PA_C.y,
    faces: { x: 1, y: 0, z: 0 },
    note: 'On a pole at the stage’s front corner, facing the audience. Sound from its back and side spills toward the desk. The PA is off to the side of a desk mic aimed up at the anchor.',
    prov: { kind: 'illustrative', reason: 'a typical small stage: the PA’s place and height are drawing defaults' },
    glyph: 'none',
  },
];

export const B02_LESSON: Lesson = {
  id: 'B02',
  labId: 'broadcast',
  title: 'News Anchors and Seated Interviews',
  subtitle: 'A centered lav about 12–25 cm from the lips, a boom just outside the frame, a desk mic where the shot allows — a channel for each speaker',
  noun: { one: 'anchor', many: 'anchors', subject: 'anchor', person: true },
  model: B02_MODEL,
  micTypeIds: ['locLav', 'shotgunShort', 'compactHyper', 'bcGoose', 'bcBoundaryDesk'],
  zones: B02_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A seated anchor or interview guest on camera, who looks to a camera, a co-anchor, a monitor or another person, handles papers and changes posture while speaking.', src: 'LESSON' },
    { title: 'WHERE YOU MEET IT', text: 'News sets, studio interviews, talk shows and public interviews: a lav on each talker, a boom just out of the shot, a gooseneck or a boundary mic on the desk.', src: 'LESSON' },
    { title: 'WHAT IT DOES', text: 'Good miking keeps each voice clear through turns and posture changes, fits the picture, and gives each speaker their own channel.', src: 'LESSON' },
    { title: 'NO SINGLE RIGHT PLACE', text: 'The shot, the movement and where the signal goes decide the place. Begin with a centered, visible lav, rehearse the real turns, and adjust by listening. Experimentation is encouraged.', src: 'LESSON' },
  ],
  sound: {
    stages: [
      { title: 'Breath from the lungs', text: 'The lungs push air up the windpipe — the power behind every word, quiet or emphatic.' },
      { title: 'The vocal folds buzz', text: 'In the voice box, low in the throat, two small folds come together and the breath sets them buzzing. That buzz is the raw sound of the voice.' },
      { title: 'The throat and mouth shape it', text: 'The throat, the tongue, the lips and the open mouth shape the buzz into vowels and words; the tongue, the teeth and the lips add the consonants.' },
      { title: 'It leaves the mouth', text: 'Almost all of it leaves through the open mouth — on m, n and ng it leaves through the nose instead. Every distance here is measured from the lips.' },
    ],
    attack: 'P, B and T push a puff of air straight out of the mouth; S sends a narrow hiss forward. A lav on the chest and a boom above are out of that path; a desk mic raised in front of the mouth may meet it.',
    body: 'The vowels carry most of the level and the tone. A lav hears them from below the chin, a boom from above with more room sound, a desk mic from in front with the desk’s bounce. These are tendencies, so check them by ear.',
    head: { diameterMm: 0, rods: 0, label: 'the mouth', strikeSrc: 'LESSON' },
  },
  setting: {
    items: [
      { id: 'anchor', label: 'the anchor', short: 'ANCHOR', note: 'The anchor sits at the desk, and every distance is measured from the lips. The head turns to the camera, the guest and the script.', prov: { kind: 'illustrative', reason: 'the shared figure seated (drawing default)' }, tag: 'THE SOURCE', scene: 'all' },
      { id: 'guest', label: 'the guest', short: 'GUEST', note: 'Beside the anchor, 80 cm along the desk: their voice reaches the other open mics near them — later and quieter. A guest angled 30–45° toward the anchor also works.', prov: { kind: 'illustrative', reason: 'the lesson L32; the spacing a drawing default' }, tag: 'BLEED', scene: 'all' },
      { id: 'desk', label: 'the desk and its papers', short: 'DESK', note: 'A hard top 45 cm below the lips: it reflects the voice into a raised mic, and the sounds of papers, a keyboard and taps travel through it.', prov: { kind: 'illustrative', reason: 'the lesson L6, L29' }, tag: 'REFLECTION', scene: 'all' },
      { id: 'clothes', label: 'the clothes and the earpiece', short: 'CLOTHES', note: 'A jacket, a tie, hair, jewelry and the earpiece’s cable can brush a lav. Wardrobe approves any change.', prov: { kind: 'illustrative', reason: 'the lesson L8, L10' }, tag: 'NOISE', scene: 'all' },
      { id: 'frame', label: 'the camera’s frame', short: 'FRAME', note: 'A boom stays just outside the widest frame; a change of shot or a second camera can bring it into the picture.', prov: { kind: 'illustrative', reason: 'the lesson L6, L15' }, tag: 'PICTURE', scene: 'studio' },
      { id: 'pa', label: 'the PA', short: 'PA', note: 'In a public interview, the PA faces the audience, but every open mic on the set hears it.', prov: { kind: 'illustrative', reason: 'a typical small stage' }, tag: 'FEEDBACK', scene: 'stage' },
    ],
    stage: 'PUBLIC: use close mics, keep as few open as you can, turn each directional mic’s rejection toward the PA, and trace every route. Avoid uncontrolled feedback.',
    studio: 'NEWS SET: a centered lav on each talker, each on its own channel; a boom just outside the widest frame, as the program mic or the fallback; a desk mic where the shot allows.',
  },
  diagnostic,
  practice: {
    task: 'Choose an anchor’s setup for a recorded interview and for a public one, describe an alternative, and explain what would justify a second mic. On a real set, with everyone’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'set', label: 'Production, shot and room', kind: 'text' },
      { id: 'mic', label: 'Mic, where it is and its pattern', kind: 'choice', choices: ['visible lav', 'hidden lav', 'boom above the frame', 'gooseneck on the desk', 'boundary on the desk', 'other'] },
      { id: 'distance', label: 'Distance from the lips, and the aim', kind: 'text' },
      { id: 'mount', label: 'Mount, garment or stand, and the desk', kind: 'text' },
      { id: 'routes', label: 'Program, recorder, earpiece and PA', kind: 'text' },
      { id: 'notes', label: 'Turns, noise, picture and decision (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The seated anchor and guest: the lips 450 mm above a 740 mm desk (the floor 1190 mm below the lips), the guest 80 cm along the desk on the anchor’s right — drawing defaults.', dims: ['yFloor'] },
    { text: 'The desk (70 cm deep, from 65 cm on the anchor’s left to 65 cm past the guest), the gooseneck’s base, the boundary’s place, the scripts — drawing defaults. The gooseneck’s 20–30 cm is the panels lesson’s drawing default; we found no source that gives one here.', dims: [] },
    { text: 'The camera (2.6 m out at eye level) and its two shots — drawing defaults. The boom’s start is calculated from the drawing: the tube’s tip 15 cm outside the widest frame on a line 45° up and 20° to the anchor’s left, the capsule the tube’s length behind it; the stand’s arm (85 cm) and its column are drawing defaults.', dims: [] },
    { text: 'The lav’s place on the chest is the shared figure’s; its distance (about 21 cm) falls inside the researched 12.5–25 cm band. The PA’s place (2.2 m out, 1.6 m to the left, 1.7 m up) — a drawing default. The head turns about its center; the desk reflects as a mirror (simplified pictures).', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every anchor, set, mic and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: seated talkers in a typical pose, the camera and its shots in typical places, the boom’s place calculated from the frame, the desk’s reflection as a mirror, mic patterns and the two-mic comb filter as textbook shapes. Distances are measured from the lips to the mic’s front (for a short shotgun, to its capsule). Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps. From 3 m up, the value in parentheses is in feet, not inches. Ask first. On skin, use only an adhesive made for skin. Overhead boom stands are set up and secured by trained crew. Avoid uncontrolled feedback.',
  copy: B02_COPY,
};
