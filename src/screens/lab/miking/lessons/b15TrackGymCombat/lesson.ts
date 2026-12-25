/**
 * B15 TRACK, GYMNASTICS AND COMBAT SPORTS — the lesson as DATA, written to
 * the 2026-10-07 journey (MEET IT and STARTING SETUPS given here). Words from
 * the owner's lesson (docs/labs/miking/source_text/B15-Track-Gymnastics-and-
 * Combat-Sports-Miking-Technique.txt; "L<n>" in comments only); research in
 * docs/labs/miking/track_gym_combat/; corrections in CORRECTIONS_LOG.md
 * "Lab 7b · group 3" — institutional wording stripped (R-07), brands, models,
 * federations and rule numbers kept off the screen (R-08: "check your event’s
 * rules"), the lightning rule and the rain-cover caution kept as the one
 * sports safety card (R-09), the practice room shared with B16 (B15-01).
 * Owner ruling 2026-10-04: suggested starting points, no sources, brands or
 * badges on screen. FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom } from '../../engine/model/types.ts';
import { BRAND_REASON, polarityDelay, removeDelay } from '../shared/bowed/bowedItems.ts';
import { B15_MODEL } from './geometry.ts';
import { B15_ZONES } from './model.ts';
import { B15_COPY } from './copy.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet track starts, gymnastics and combat sports from a microphone’s point of view: where the action is, what keeps a mic out of it, and how distance and angle change what a mic in an approved place picks up.',
    credit: { scenarios: ['tg.meet.1', 'tg.meet.2', 'tg.meet.3'], note: 'Answer the three checks on approval, angle and what one fixed mic can cover.' },
    takeaway: 'The action is brief and always moving, and a mic may go only in an approved place. From there, distance and angle decide how much detail reaches it. No mic can zoom in on a sound.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real starting setups drawn on the plans — a fixed shotgun on one sector, two mics on the same actions, a ringside mic, a stereo view of the floor, a boundary mic on a hard surface — then what to settle before any mic goes up.',
    credit: { scenarios: ['tg.set.1', 'tg.set.2', 'tg.set.3'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Start with one useful detail sector and the ambience. Put each mic in an approved place, on its own support, clear of the apparatus and the ring. Add a channel only for a gap you can name.',
  },
  microphone: {
    title: 'The pickup methods',
    goal: 'Choose a pickup method by what it contributes and what limits it — a fixed directional, a compact directional, a boundary mic on a hard surface, an approved plant (a mic placed near the action), the ambience — not by a label or a brand.',
    credit: { scenarios: ['tg.mic.1', 'tg.mic.2', 'tg.mic.3', 'tg.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A fixed detail mic covers one place clearly, and the ambience keeps the venue sound steady. Sound through the air and vibration through a structure take different paths. Choose by the perspective you want.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and work the mic yourself in the practice room — its place in the equipment area, its height and its aim — and see the range and the angle change between A, B and C.',
    credit: { scenarios: ['tg.place.1', 'tg.place.2', 'tg.place.3', 'tg.rec.2'], interactive: 'twoZones', note: 'Rest the mic at two different suggested starting points in its equipment area, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'From one approved area, each source point is at a different range and angle: aim at the source’s height, change one thing at a time, and never move into the walking path.',
  },
  context: {
    title: 'Live checks',
    goal: 'Plan the coverage and be honest about its gaps, tell airborne sound from a structure’s rattles, check the headroom of the whole chain, and keep a supplied cue feed on its own input.',
    credit: { scenarios: ['tg.ctx.1', 'tg.ctx.2', 'tg.ctx.3', 'tg.rec.3'], interactive: 'liveChecks', note: 'Give every zone on the coverage map a fair tag, compare every mount, AND set a chain with headroom for every event, then answer the four checks.' },
    takeaway: 'On the coverage map, name where one mic hands off to the next. Keep airborne sound apart from structure noise, check every stage of the chain, and keep a supplied cue on its own controllable input.',
  },
  twoMic: {
    title: 'Two mics, one moving action',
    goal: 'Two mics at different distances hear one walking source at different times: watch the delay and the comb filtering change from A to C, then see what polarity does and does not change.',
    credit: { scenarios: ['tg.two.1', 'tg.two.2', 'tg.two.3'], interactive: 'polarityVsDelay', note: 'Flip the second mic’s polarity both ways AND walk the source, then answer the three checks.' },
    takeaway: 'Movement changes the path difference, so one delay cannot align every point. Choose a dominant detail feed, reduce the overlap, and check the sum in mono.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the aim, the height, the mount and the chain first — then reach for processing.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a practice session in order, choose and justify setups for two briefs, and say what would justify another detail channel.',
    credit: { scenarios: ['tg.prac.order', 'tg.prac.gain', 'tg.prac.setup1', 'tg.prac.setup2', 'tg.prac.3', 'tg.mix.1', 'tg.mix.2', 'tg.mix.3'], note: 'Put the session in order, answer the gain check, complete both briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real, approved practice.' },
    takeaway: 'To pass, use approved places, keep one useful sector and an ambience bed, tell sound in the air from vibration in the structure, leave headroom in the chain, and name a fallback. Adding channels or moving a mic closer into the action space does not pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: tg.meet.* L9, L56, L60 · tg.set.*
 * L180, L86–L87, L111 · tg.mic.* L41, L44, L29 · tg.place.* L207–L209 ·
 * tg.ctx.* L120, L59, L122 · tg.two.* L198–L199 · tg.prac.* / tg.mix.* L195,
 * L150, L59. */
const scenarios: MikingScenario[] = [
  {
    id: 'tg.meet.1',
    page: 'meet',
    prompt: 'You have media accreditation (a press pass). May you put a small mic on the ring?',
    options: ['Only with approval for the whole installation', 'If it is small and kept well out of the way', 'Once the ring’s officials have had a look at it'],
    correct: 'Only with approval for the whole installation',
    explain: 'Accreditation alone does not authorize a mic on an apparatus, a ring or a mat. The mount, its wind cover, its cable route and any operator movement must all be approved together, as one installation.',
    why: {
      'If it is small and kept well out of the way': 'A small mic still needs approval. Its small size does not make the mount acceptable.',
      'Once the ring’s officials have had a look at it': 'Looking at it is not approving it. Approval comes through the event’s plan.',
    },
  },
  {
    id: 'tg.meet.2',
    page: 'meet',
    prompt: 'A shotgun at M1 is aimed at B (2 m). The source walks to A. What changes for the mic?',
    options: ['It is farther and 45° off the axis', 'Nothing, while the gain stays fixed', 'It gets louder from the side lobe'],
    correct: 'It is farther and 45° off the axis',
    explain: 'A is about 2.83 m away and 45° to the side, so the source is quieter compared with the room. The tone also changes off the axis, the higher frequencies first.',
    why: {
      'Nothing, while the gain stays fixed': 'The gain is fixed; the distance and the angle are not.',
      'It gets louder from the side lobe': 'Off the axis a directional mic picks up less, not more.',
    },
  },
  {
    id: 'tg.meet.3',
    page: 'meet',
    prompt: 'A fixed mic covers a sprint start well. What happens once the runners leave the blocks?',
    options: ['They soon leave its sector', 'It follows them down the lanes', 'It hears them better as they speed up'],
    correct: 'They soon leave its sector',
    explain: 'A start mic may stop giving useful running detail almost at once. Fixed sectors along the straight and a steady ambience take over. Never move a mic into a lane to follow the runners.',
    why: {
      'It follows them down the lanes': 'A fixed mic stays where it was approved; the runners do not.',
      'It hears them better as they speed up': 'Speed does not bring them closer to a mic they are running away from.',
    },
  },
  {
    id: 'tg.set.1',
    page: 'setups',
    prompt: 'You hear thunder at an outdoor track. Where do you go?',
    options: ['A substantial building or hard-topped car', 'Under the grandstand’s open roof, at its edge', 'Into the team shelter beside the track'],
    correct: 'A substantial building or hard-topped car',
    explain: 'Shelter at once in a substantial building or a hard-topped vehicle — open shelters are not safe. Leave the equipment, and wait 30 minutes after the last thunder.',
    why: {
      'Under the grandstand’s open roof, at its edge': 'An open structure is not a safe lightning shelter.',
      'Into the team shelter beside the track': 'A team or rain shelter is not a safe lightning shelter.',
    },
  },
  {
    id: 'tg.set.2',
    page: 'setups',
    prompt: 'You want the sound of vault landings. Where does the mic go?',
    options: ['Beyond the landing and recovery space', 'Beside the table, right at the landing height', 'Clamped to the board’s safety collar'],
    correct: 'Beyond the landing and recovery space',
    explain: 'The run-up, board, table, landing mats and the recovery space past them stay clear. The mic goes beyond all of it, on its own support, aimed at the landing area.',
    why: {
      'Beside the table, right at the landing height': 'Beside the table is inside the vault’s working space.',
      'Clamped to the board’s safety collar': 'Safety parts are never a place to mount a mic. Attach nothing to them.',
    },
  },
  {
    id: 'tg.set.3',
    page: 'setups',
    prompt: 'Space at ringside is tight. Where may the mic go?',
    options: ['Only at an assigned ringside place', 'On the apron, if it is taped down firmly', 'In the corner of the apron nobody is using'],
    correct: 'Only at an assigned ringside place',
    explain: 'The apron and the corners are kept for the seconds (the corner helpers), the officials, the cleaning crew and medical access. A ringside mic stands at an assigned position, on its own support.',
    why: {
      'On the apron, if it is taped down firmly': 'Taping it down does not make the apron an approved place.',
      'In the corner of the apron nobody is using': 'A neutral corner is not spare audio space either.',
    },
  },
  {
    id: 'tg.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · What is the border around a wrestling mat for?',
    options: ['Protection, and action can continue into it', 'A strip where the crew may set up their mics', 'Coaches, who may stand in it at will'],
    correct: 'Protection, and action can continue into it',
    explain: 'The protection border is part of the competition space: the action can carry on into it before the match is stopped. The border is never a place for a mic. The mic goes outside the mat, the border and the open space around them.',
    why: {
      'A strip where the crew may set up their mics': 'It is a protection area, not a crew strip.',
      'Coaches, who may stand in it at will': 'Coaches have their own places; the border protects the athletes.',
    },
  },
  {
    id: 'tg.mic.1',
    page: 'microphone',
    prompt: 'Can a boundary mic laid on a soft gymnastics mat work as intended?',
    options: ['Not well: a soft mat is the wrong surface', 'Well enough, because the mat is large and flat', 'It will, once the gain is turned up more'],
    correct: 'Not well: a soft mat is the wrong surface',
    explain: 'A boundary mic is built for a large, flat, hard surface. A soft mat, or a raised or small surface, does not let it work as designed. A good result on a hard floor does not prove that a mat will work.',
    why: {
      'Well enough, because the mat is large and flat': 'Large and flat is not enough: it also has to be hard.',
      'It will, once the gain is turned up more': 'Gain does not change the surface the mic is lying on.',
    },
  },
  {
    id: 'tg.mic.2',
    page: 'microphone',
    prompt: 'A mic rigidly clamped to an apparatus frame rumbles and rattles. What is a good first move?',
    options: ['Try a separate support off the frame', 'Cut the lows hard and keep the clamp', 'Tighten the clamp until it is silent'],
    correct: 'Try a separate support off the frame',
    explain: 'A rigid mount carries the frame’s vibration. The fix is a mic on its own support, off the frame, or a wider feed. EQ does not change the path.',
    why: {
      'Cut the lows hard and keep the clamp': 'The filter also cuts low sound from the action, and the vibration path stays.',
      'Tighten the clamp until it is silent': 'A tighter clamp couples the mic to the frame even more.',
    },
  },
  {
    id: 'tg.mic.3',
    page: 'microphone',
    prompt: 'In a reflective arena, do you choose a shotgun or a compact directional?',
    options: ['Compare both from the same place', 'The shotgun, as it reaches farther', 'The compact, as shotguns fail indoors'],
    correct: 'Compare both from the same place',
    explain: 'A shotgun’s rejection changes with frequency, and the mic has no set reach. It is not ruled out indoors either. The room and the motion decide, so compare the two mics from the same permitted point.',
    why: {
      'The shotgun, as it reaches farther': 'No mic has a fixed reach. A narrow pattern rejects sound from the sides; it does not bring the source closer.',
      'The compact, as shotguns fail indoors': 'A shotgun is not automatically wrong indoors: listen in the actual room.',
    },
  },
  {
    id: 'tg.place.1',
    page: 'placement',
    prompt: 'You lower the capsule from about 1.2 m to about 0.6 m to pick up contact sounds near the floor. What is a fair concern?',
    options: ['It may miss a standing talker', 'It can no longer hear the floor', 'It now needs a much higher gain'],
    correct: 'It may miss a standing talker',
    explain: 'A low mic may give useful contact detail but miss a standing talker or an official. A higher mic may stay steadier. Re-aim at the same source and compare.',
    why: {
      'It can no longer hear the floor': 'Lower and re-aimed, it hears the floor action better, not worse.',
      'It now needs a much higher gain': 'Lowering the mic changes its angle. It does not mean you need much more gain.',
    },
  },
  {
    id: 'tg.place.2',
    page: 'placement',
    prompt: 'The mic is aimed at B. You turn it 30° away, then turn it back. Why turn it back?',
    options: ['To restore the baseline before the next change', 'Because 30° is too far for the mic to work', 'So that the gain can be raised for the next trial'],
    correct: 'To restore the baseline before the next change',
    explain: 'Change one variable, then restore it: the next comparison starts from the same baseline, and a change in the target is not mistaken for a change in the mic.',
    why: {
      'Because 30° is too far for the mic to work': 'The 30° trial is a comparison, not a failure.',
      'So that the gain can be raised for the next trial': 'The gain stays the same within a sequence.',
    },
  },
  {
    id: 'tg.place.3',
    page: 'placement',
    prompt: 'M1 moves from 2 m to 4 m from B, the room unchanged. What do you expect?',
    options: ['About 6 dB less source, the same room', 'The same balance, just a little quieter', 'More isolation, as the mic is farther away'],
    correct: 'About 6 dB less source, the same room',
    explain: 'Doubling the distance costs about 6 dB of direct sound in the open; the room does not drop with it. Match the loudness before you compare, and do not use these practice distances at a live event.',
    why: {
      'The same balance, just a little quieter': 'The source gets quieter but the room does not, so the balance changes.',
      'More isolation, as the mic is farther away': 'Farther means less isolation from the room, not more.',
    },
  },
  {
    id: 'tg.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What are the practice room’s 2 m and 2.83 m?',
    options: ['Distances for this practice layout only', 'The sport’s smallest safe mic distance', 'The distances a live event will approve'],
    correct: 'Distances for this practice layout only',
    explain: 'They are practice distances for a quiet room. A live event’s places come from its own approved survey, not from the practice.',
    why: {
      'The sport’s smallest safe mic distance': 'No sport’s rule is behind the practice layout.',
      'The distances a live event will approve': 'A live event approves its own places from its own plan.',
    },
  },
  {
    id: 'tg.ctx.1',
    page: 'context',
    prompt: 'The canvas and the frame rumble through the ring mic, though the action itself sounds fine. What do you do next?',
    options: ['Try an independently supported mic', 'Turn the whole ring channel down a long way', 'Add a gate so the rumble stops'],
    correct: 'Try an independently supported mic',
    explain: 'If the action sounds clear but the rumble stays, the rumble most likely comes through the structure. Try a mic on its own support, off the ring. Using a contact sensor on purpose is a separate choice.',
    why: {
      'Turn the whole ring channel down a long way': 'Lowering it loses the action along with the rumble.',
      'Add a gate so the rumble stops': 'A gate opens on the action and lets the rumble through with it.',
    },
  },
  {
    id: 'tg.ctx.2',
    page: 'context',
    prompt: 'An authorized feed of the start cue is offered. How is it used?',
    options: ['On its own input, with its delay checked', 'Instead of the action mic at the start', 'As the official record of the start time'],
    correct: 'On its own input, with its delay checked',
    explain: 'A supplied cue or music feed stays separate from the action mic: check its level, its delay compared with the room sound, and your right to use it. It is never an official timing record.',
    why: {
      'Instead of the action mic at the start': 'The cue feed carries the cue; the action mic carries the sound of the runners leaving the blocks.',
      'As the official record of the start time': 'A production feed is not an official timing measurement.',
    },
  },
  {
    id: 'tg.ctx.3',
    page: 'context',
    prompt: 'The bell distorts, though the output fader is low. Where do you look?',
    options: ['The first stage that overloads', 'The output fader, lower again', 'A filter after the mix bus'],
    correct: 'The first stage that overloads',
    explain: 'Check the mic, the transmitter, the preamp and the converter: lower the gain at the stage that clipped, or use suitable approved hardware. A low output fader does not undo the clipping.',
    why: {
      'The output fader, lower again': 'A low output fader does not undo an earlier clip.',
      'A filter after the mix bus': 'A filter cannot repair a clipped peak.',
    },
  },
  {
    id: 'tg.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where does a ringside mic stand?',
    options: ['At an assigned ringside position', 'On the apron, by a neutral corner', 'Under the bottom rope, out of sight'],
    correct: 'At an assigned ringside position',
    explain: 'On an independent stand at an assigned position, aimed through a permitted path — the ropes stay untouched. The apron, the corners and the steps stay untouched too, unless the event’s plan puts a mic there.',
    why: {
      'On the apron, by a neutral corner': 'The apron and the corners are not audio space unless the event’s plan says so.',
      'Under the bottom rope, out of sight': 'No mic, stand or cable goes through or under the ropes.',
    },
  },
  {
    id: 'tg.two.1',
    page: 'twoMic',
    prompt: 'M1 and M2 sit 2 m from B, one on each side of the walk. How does sound from a source on the walk reach them?',
    options: ['At the same time, all along the walk', 'At different times that keep changing', 'With M2 about 6 ms behind M1'],
    correct: 'At the same time, all along the walk',
    explain: 'The two places are mirror images across the walking line: every point on it is equally far from both, so adding the two mics together causes no comb filtering there. Move one mic back and that stops being true.',
    why: {
      'At different times that keep changing': 'The arrival times differ only when the two paths are unequal. Here the paths stay equal.',
      'With M2 about 6 ms behind M1': 'Equal paths mean no delay between the two mics anywhere on the line.',
    },
  },
  polarityDelay('tg.two.2'),
  {
    id: 'tg.two.3',
    page: 'twoMic',
    prompt: 'Both detail mics are open and the tone turns hollow as the action moves. What do you do first?',
    options: ['Choose a dominant detail feed', 'Flip one mic’s polarity for good', 'Delay one mic for the whole event'],
    correct: 'Choose a dominant detail feed',
    explain: 'Choose a dominant detail feed, reduce the overlap, and improve the aim from the approved place. Only then consider a delay, for one known target that stays in one place. Check the sum in mono and in the real downmix.',
    why: {
      'Flip one mic’s polarity for good': 'A polarity setting that helps at one point can make another point worse.',
      'Delay one mic for the whole event': 'The source moves; one delay fits one point.',
    },
  },
  {
    id: 'tg.prac.gain',
    page: 'practice',
    prompt: 'In the practice, a gentle clap peaks at −30 dBFS. Your strongest repeatable clap is louder. Where do you set the gain?',
    options: ['Set the loudest safe peak near −12 dBFS', 'Bring the quiet clap up to −6 dBFS', 'Leave it as it is, and normalize it later'],
    correct: 'Set the loudest safe peak near −12 dBFS',
    explain: 'In this quiet practice the loudest safe peak is your strongest repeatable gentle clap: set it near −12 dBFS, then keep more margin for an unpredictable event — a suggested starting point, not a broadcast standard.',
    why: {
      'Bring the quiet clap up to −6 dBFS': 'With a quiet clap already at −6 dBFS, your strongest clap may clip.',
      'Leave it as it is, and normalize it later': 'Normalizing later cannot fix a clip, or the noise of a gain set too low.',
    },
  },
  {
    id: 'tg.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second detail channel?',
    options: ['A gap found by testing the first one', 'A bigger sound from more channels', 'Spare inputs left on the mixer'],
    correct: 'A gap found by testing the first one',
    explain: 'Start with one useful detail sector and the ambience; add a channel only when testing shows a gap and you can name it.',
    why: {
      'A bigger sound from more channels': 'More channels add overlap and peaks to manage, not size.',
      'Spare inputs left on the mixer': 'An unused input is not a reason to add a mic.',
    },
  },
  {
    id: 'tg.mix.1',
    page: 'practice',
    prompt: 'A boundary mic worked well on a hard floor. Does that result carry over to a soft mat?',
    options: ['It does not: the surface differs', 'It does, because it is the very same mic', 'It does, once the gain is matched'],
    correct: 'It does not: the surface differs',
    explain: 'Keep separate notes for a mic on a surface and a raised mic. A good boundary mic result on a hard, flat surface does not prove that a soft mat will work.',
    why: {
      'It does, because it is the very same mic': 'The mic is the same; the surface it relies on is not.',
      'It does, once the gain is matched': 'Matching gain does not change the surface.',
    },
  },
  removeDelay('tg.mix.2'),
  {
    id: 'tg.mix.3',
    page: 'practice',
    prompt: 'The routine music reaches the action mics and also arrives as a direct feed. What is a fair concern?',
    options: ['Two copies of the music, one late', 'The direct feed is too clean', 'The action mics stop picking up sound'],
    correct: 'Two copies of the music, one late',
    explain: 'The room version reaches the action mics later than the direct feed: summing several delayed versions smears the music. Document the feed’s delay and avoid equal-level copies.',
    why: {
      'The direct feed is too clean': 'A direct feed is meant to be clean. The problem is the delay between the versions.',
      'The action mics stop picking up sound': 'They still pick up sound. The music just reaches them late.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'tg.sym.gone',
    observation: 'The action disappears from the detail feed',
    firstChecks: 'The aim, the source’s height, the distance — and bodies or cameras in the way?',
    options: ['Check the aim, the height and the path', 'Move the stand much closer to the action', 'Raise the gain until it comes back'],
    correct: 'Check the aim, the height and the path',
    explain: 'Use another approved sector or a broader pickup; never advance into the performance space. Gain raises the room with the action.',
    why: {
      'Move the stand much closer to the action': 'Moving closer puts the stand in the performance space. Use another approved sector.',
      'Raise the gain until it comes back': 'Gain raises the room and the crowd along with it.',
    },
  },
  {
    id: 'tg.sym.hollow',
    observation: 'A sharp or hollow tone that changes as the action moves',
    firstChecks: 'Off-axis tone, reflections — or two feeds open on one action?',
    options: ['Solo each mic, then reduce the overlap', 'Boost the highs on both channels', 'Flip a polarity and leave it there'],
    correct: 'Solo each mic, then reduce the overlap',
    explain: 'Listen to each mic alone, then reduce the overlap and repeat at several points. When the comb filtering changes, the paths are changing.',
    why: {
      'Boost the highs on both channels': 'EQ cannot remove comb filtering that shifts as the source moves.',
      'Flip a polarity and leave it there': 'Polarity moves the notches; it does not remove the delay.',
    },
  },
  {
    id: 'tg.sym.rumble',
    observation: 'Rumble or rattles under the action',
    firstChecks: 'The mount, the frame, the platform — and a cable bypassing the suspension?',
    options: ['Check the mount and the cable path', 'Add a steep low cut and move on', 'Tape the cable tightly to the stand'],
    correct: 'Check the mount and the cable path',
    explain: 'Try an independent support or a compatible isolation mount, once it is approved, and keep the cable from bridging the suspension. EQ does not fix the cause.',
    why: {
      'Add a steep low cut and move on': 'The cut removes low sound from the action and leaves the cause in place.',
      'Tape the cable tightly to the stand': 'A tight cable bridges the suspension and carries more vibration.',
    },
  },
  {
    id: 'tg.sym.dist',
    observation: 'The cue or an impact distorts',
    firstChecks: 'The capsule, the adapter or transmitter, the input, the bus — which overloads first?',
    options: ['Find the stage that overloads first', 'Lower the output fader a little', 'Add a limiter after the mixer'],
    correct: 'Find the stage that overloads first',
    explain: 'Reduce the gain at the affected stage, or use suitable approved hardware; a limiter cannot undo an earlier clip.',
    why: {
      'Lower the output fader a little': 'The output fader only scales what already clipped.',
      'Add a limiter after the mixer': 'A limiter after the clip cannot repair it.',
    },
  },
  {
    id: 'tg.sym.crowd',
    observation: 'The crowd or the music dominates the detail',
    firstChecks: 'The mic’s axis, the PA’s place, the open channels, a supplied feed’s delay?',
    options: ['Check the axis and the open channels', 'Turn the ambience pair right off for now', 'Aim the detail mic at the PA'],
    correct: 'Check the axis and the open channels',
    explain: 'Choose a sector you have tested, and set the ambience level on purpose. The mix depends on what sits on the mic’s axis and which channels are open.',
    why: {
      'Turn the ambience pair right off for now': 'Then the steady sound of the venue is gone too.',
      'Aim the detail mic at the PA': 'That puts the music on the axis — the opposite of what you want.',
    },
  },
  {
    id: 'tg.sym.jump',
    observation: 'The fallback changes the perspective abruptly',
    firstChecks: 'A gain mismatch, gates, different noise beds?',
    options: ['Rehearse a smooth transition', 'Gate the fallback channel harder', 'Switch faster, so nobody notices'],
    correct: 'Rehearse a smooth transition',
    explain: 'Rehearse the change with a stable venue ambience underneath, matched in level, so the sound does not jump when you lose the detail feed.',
    why: {
      'Gate the fallback channel harder': 'A hard gate makes the venue drop in and out.',
      'Switch faster, so nobody notices': 'A faster cut makes the jump more obvious, not less.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'tg.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of the practice session in the order you would do them.',
    steps: [
      { text: 'Map the source, equipment and walking areas, plus the fallback', early: 'The map comes first.' },
      { text: 'Log each mic, its pattern, power, gain and filters', early: 'Log the chain once the map is drawn.' },
      { text: 'Make three gentle claps at A, B and C with the gain unchanged', early: 'Compare once everything is logged.' },
      { text: 'Turn the mic 30° away from B, then aim it back at B', early: 'Aim trials come after the fixed comparison.' },
      { text: 'Swap in the compact mic, then try twice the range', early: 'Pattern and range come after the aim.' },
      { text: 'Overlap M1 and M2: solo, mono, stereo — choose a dominant feed', early: 'The overlap comes after the single-mic trials.' },
      { text: 'Mute the detail, check the fallback, repeat the B trial', early: 'The fallback and the final repeat come last.' },
    ],
    explain: 'A sensible order: the map, the log, the fixed comparison, the aim, the pattern and range, the overlap, the fallback — then the repeat to check consistency.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'tg.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A wrestling event: two event-assigned places outside the mat, three channels and a busy protection area.',
    setups: [
      { id: 'a', label: 'A directional at each assigned place, plus a wider venue feed', ok: true, power: 'phantom', feedback: 'A suggested start: one dominant action feed per sector, and the wider feed for the gaps.' },
      { id: 'b', label: 'One directional on the center, a stereo ambience pair for the rest', ok: true, power: 'phantom', feedback: 'A suggested start: a single sector supported by a wider feed. Just do not call it complete coverage.' },
      { id: 'c', label: 'A mic taped in the protection border for the edge action', ok: false, power: 'phantom', feedback: 'The protection area is not a place for a mic: the action can carry on into it.' },
      { id: 'd', label: 'A small mic hidden at a mat joint near the center', ok: false, power: 'phantom', feedback: 'Never hide anything hard in the mat: an athlete could strike it or snag on it.' },
      { id: 'e', label: 'The coach’s shouts as the main mat perspective', ok: false, power: 'phantom', feedback: 'A coach’s voice is not the sound of the mat. Do not let it become the whole perspective.' },
    ],
    reasons: [
      { id: 'r.outside', label: 'Each mic stands outside the mat, the border and the open space around them', role: 'required', feedback: 'Say where each mic is approved to be.' },
      { id: 'r.wide', label: 'A wider feed carries what bodies block', role: 'required', feedback: 'Say what covers the gaps.' },
      { id: 'r.heights', label: 'Standing and low source heights both tried', role: 'optional', feedback: 'A fair reason — a low angle may miss the referee.' },
      BRAND_REASON('wrestling mat'),
      { id: 'r.gain', label: 'More gain makes up for the distance to the edge', role: 'wrong', feedback: 'Gain raises the room too; it does not repair placement.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: places outside the competition space, one dominant sector at a time, and a wider feed for the gaps.',
  },
  {
    id: 'tg.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A gymnastics floor final: the routine music in the room, an authorized music feed on offer, and landings that you want to pick up.',
    setups: [
      { id: 'a', label: 'A perimeter directional sector, a stereo venue view, the music feed on its own input', ok: true, power: 'phantom', feedback: 'A suggested start: you can control the detail, the venue sound and the music separately. Log the feed’s delay.' },
      { id: 'b', label: 'A stereo venue view, with the music feed kept separate', ok: true, power: 'phantom', feedback: 'A suggested start where no detail sector is approved. It carries the routine and the room, and you can still control the music.' },
      { id: 'c', label: 'A mic on the floor’s edge where the gymnast lands', ok: false, power: 'phantom', feedback: 'The border and the landing space stay clear.' },
      { id: 'd', label: 'The music feed and every room mic summed at equal level', ok: false, power: 'phantom', feedback: 'Several delayed copies of the music smear it: avoid equal-level delayed versions.' },
      { id: 'e', label: 'Ask the gymnast to repeat a hard landing for a level check', ok: false, power: 'phantom', feedback: 'Test only during a normal, authorized warm-up. Never ask for repeated hard landings for the sound.' },
    ],
    reasons: [
      { id: 'r.clear', label: 'Every mic stays beyond the border and the landing space', role: 'required', feedback: 'Say how the mics stay clear.' },
      { id: 'r.music', label: 'The music feed is separate, its delay known', role: 'required', feedback: 'Say how the music is handled.' },
      { id: 'r.mono', label: 'The stereo view is checked in mono', role: 'optional', feedback: 'A fair reason.' },
      BRAND_REASON('gymnastics floor'),
      { id: 'r.close', label: 'Closer to the apparatus is always better', role: 'wrong', feedback: 'Closer can bring in the apparatus’s rattles and put the mic in the gymnast’s space.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: mics clear of the border and the landings, the music separately controllable, and the venue view checked in mono.',
  },
];

const predictions: Lesson['predictions'] = {
  meet: { prompt: 'Before you look: the mic at M1 is aimed at B. Which source point will it hear least clearly?', options: ['A or C, off to the side', 'B, straight ahead', 'All three the same'], after: 'Now step through TARGET.' },
  microphone: { prompt: 'Which method gives the steadiest sense of the venue?', options: ['The ambience pair', 'The fixed shotgun', 'The low plant'], after: 'Now step through each METHOD.' },
  placement: { prompt: 'Predict: you move M1 from 2 m to 4 m from B. How does the source change compared with the room?', options: ['About 6 dB less', 'About the same', 'About 6 dB more'], after: 'Rest the mic in two different blue starting points and read what each one suggests.' },
  context: { prompt: 'The converter reads −8 dBFS on the bell. Is the chain safe?', options: ['It may not be', 'It is safe', 'Only with a low fader'], after: 'Now find the first overloaded stage.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then use WALK to move the sound.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'meet',
    prompt: 'What authorizes a mic on an apparatus, a ring or a mat?',
    options: ['Approval for the whole installation', 'Media accreditation for the venue', 'A small mic placed out of sight'],
    correct: 'Approval for the whole installation',
    explain: 'The mount, the cover, the cable and any movement are approved together; accreditation alone authorizes none of it.',
    why: { 'Media accreditation for the venue': 'Accreditation lets you in; it does not approve a mount.', 'A small mic placed out of sight': 'Being small and out of sight does not mean that a mic is approved.' },
  },
  {
    id: 'q.2',
    covers: 'meet',
    prompt: 'A source moves from 2 m to 4 m from the mic. About how much weaker is its direct sound?',
    options: ['About 6 dB weaker', 'About 12 dB weaker', 'No change at all'],
    correct: 'About 6 dB weaker',
    explain: 'Twice the distance gives about 6 dB less direct sound in the open, while the sound of the room stays the same.',
    why: { 'About 12 dB weaker': 'Doubling the distance costs about 6 dB, not 12.', 'No change at all': 'Distance always matters to the direct sound.' },
  },
  {
    id: 'q.3',
    covers: 'meet',
    prompt: 'How does a shotgun’s off-axis rejection behave?',
    options: ['It changes with frequency', 'It gives the mic a fixed reach', 'It cancels the room equally indoors and out'],
    correct: 'It changes with frequency',
    explain: 'Its rejection depends on frequency and angle; it gives no fixed reach, and the room changes the result.',
    why: { 'It gives the mic a fixed reach': 'No mic has a fixed reach.', 'It cancels the room equally indoors and out': 'Indoors, reflections reach it from every side, so it cannot cancel the room.' },
  },
  {
    id: 'q.4',
    covers: 'setups',
    critical: true,
    prompt: 'You hear thunder during an outdoor track session. Where is it safe to go?',
    options: ['A substantial building or hard-topped car', 'The open shelter beside the start area', 'Under the grandstand’s open roof, at its edge'],
    correct: 'A substantial building or hard-topped car',
    explain: 'Shelter at once; open shelters are not safe. Wait 30 minutes after the last thunder.',
    why: { 'The open shelter beside the start area': 'An open shelter is not a safe lightning shelter.', 'Under the grandstand’s open roof, at its edge': 'An open structure is not a safe lightning shelter.' },
  },
  {
    id: 'q.5',
    covers: 'setups',
    critical: true,
    prompt: 'A mic in the ring area is struck during a bout. What now?',
    options: ['Mute it; retrieve it only when allowed', 'Reach in and fix it quickly between rounds', 'Leave it up and raise the others'],
    correct: 'Mute it; retrieve it only when allowed',
    explain: 'Medical and official access come first. Mute the feed, use the fallback, and retrieve the mic only when the event authority releases the area.',
    why: { 'Reach in and fix it quickly between rounds': 'Between rounds the ring belongs to the corners and the officials.', 'Leave it up and raise the others': 'A struck mic may now point anywhere — mute it.' },
  },
  {
    id: 'q.6',
    covers: 'setups',
    prompt: 'Why keep the supplied cue feed separate from the action mic?',
    options: ['Each can be controlled on its own', 'It halves the risk of feedback', 'The rules ask for two channels'],
    correct: 'Each can be controlled on its own',
    explain: 'Separate inputs let the cue and the action be balanced, delayed or muted independently.',
    why: { 'It halves the risk of feedback': 'Separate inputs do not change feedback: it comes from a mic hearing a speaker it feeds.', 'The rules ask for two channels': 'It is a production choice, not a rule.' },
  },
];

export const B15_LESSON: Lesson = {
  id: 'B15',
  labId: 'broadcast',
  title: 'Track, Gymnastics and Combat Sports',
  subtitle: 'Fixed detail from approved places, a stable venue view — starts, landings, rings and mats kept clear, sound in the air kept apart from vibration in the structure',
  noun: { one: 'venue', many: 'venues', about: 'miking action at track, gymnastics and combat sports', subject: 'the venue' },
  model: B15_MODEL,
  micTypeIds: ['shotgunShort', 'scSupercard'],
  zones: B15_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Starts, footwork, landings, apparatus and combat action — track running, artistic gymnastics, boxing, wrestling and judo — picked up from permitted places while the performance space stays clear.', src: 'LESSON-B15' },
    { title: 'APPROVAL FIRST', text: 'Accreditation alone does not authorize a mic on an apparatus, a ring or a mat. The whole installation — mount, cover, cable, any movement — must be approved, and every athlete, official, coach, medical and emergency route must stay open.', src: 'LESSON-B15' },
    { title: 'DETAIL AND AMBIENCE', text: 'A fixed detail feed covers one named place, called a sector; an ambience feed carries the venue through the gaps. Neither does both jobs equally well, so start with one useful sector and the ambience.', src: 'LESSON-B15' },
    { title: 'THE PRACTICE ROOM', text: 'Here you practice in a quiet room: three source points on one walking line, with one equipment area on each side. These are suggested starting points — experimentation is encouraged; your ears and the room decide.', src: 'LESSON-B15' },
  ],
  sound: {
    stages: [
      { title: 'Brief and moving', text: 'A start, a landing or a punch is short, and it happens in a different place each time. A mic aimed at one place hears the next action from farther away and off its axis.' },
      { title: 'Air and structure', text: 'Apparatus, rings and platforms carry their own rattles and rumble. A mic touching them hears the structure; a mic on its own support hears the action through the air.' },
      { title: 'Everything else', text: 'Bells, whistles, start cues, routine music and the PA can be louder than the action you want — and they can sit on the mic’s axis too.' },
    ],
    attack: 'A start from the blocks, a landing, a punch — short transients, the clearest cue of where the action is.',
    body: 'The venue and its crowd — the continuous bed under every action.',
    head: { diameterMm: 0, rods: 0, label: 'the practice room', strikeSrc: 'LESSON-B15' },
  },
  setting: {
    items: [
      { id: 'cue', label: 'start cues, bells and whistles', short: 'CUES', note: 'They can peak far above the detail you want. Keep headroom for them, and keep a supplied cue feed separately controllable — never patched from the start or timing system.', prov: { kind: 'illustrative', reason: 'the lesson L58–L59, L107' }, tag: 'PEAKS', scene: 'all' },
      { id: 'music', label: 'routine music and the PA', short: 'MUSIC · PA', note: 'Music spill may be part of the event; a clean authorized music feed stays separate, its delay logged. Avoid summing several equally loud delayed copies.', prov: { kind: 'illustrative', reason: 'the lesson L99, L104' }, tag: 'SPILL', scene: 'all' },
      { id: 'apparatus', label: 'apparatus, rings and platforms', short: 'STRUCTURE', note: 'They pass mechanical noise into their supports. A mic near a frame may pick up more rattles than useful sound from the action.', prov: { kind: 'illustrative', reason: 'the lesson L81, L111' }, tag: 'VIBRATION', scene: 'all' },
      { id: 'bodies', label: 'athletes, officials and crews', short: 'PEOPLE', note: 'Bodies block one mic and then another as the action turns; their routes are never a place for a stand or a cable.', prov: { kind: 'illustrative', reason: 'the lesson L132, L158' }, tag: 'IN THE WAY', scene: 'all' },
      { id: 'camera', label: 'the cameras', short: 'CAMERAS', note: 'Agree on the mic positions with the camera and apparatus crews before installation.', prov: { kind: 'illustrative', reason: 'the lesson L18, L83' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'weather', label: 'wind, rain, sweat and dust', short: 'WEATHER', note: 'A windscreen does not make a mic waterproof, and a mic that tolerates humidity is not protected from a soaking. Mute a soaked mic, and replace it only when the area is released.', prov: { kind: 'illustrative', reason: 'the lesson L169–L179' }, tag: 'WIND', scene: 'all' },
    ],
    stage: 'Commentary, interviews and approved official speech stay separate from the action feed; cues and music go on their own inputs. Action and crowd mics generally do not need to go through the venue’s PA. Check that sound and picture stay in sync through the real chain.',
    studio: 'A quiet practice allows one change at a time and a repeatable source — but it cannot prove how well a mic is isolated in an arena, how it takes a hit, or how high the peaks of a real event go.',
  },
  diagnostic,
  practice: {
    task: 'Put a practice session in order, choose and justify setups for a wrestling event and a gymnastics floor final, and say what would justify another detail channel. If you have approval to work at a real practice, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'event', label: 'Sport or mock case, who approved the setup, and its footprint', kind: 'text' },
      { id: 'target', label: 'Target action and intended perspective', kind: 'text' },
      { id: 'method', label: 'Method', kind: 'choice', choices: ['fixed directional', 'compact directional', 'boundary on a hard surface', 'approved plant', 'ambience', 'other'] },
      { id: 'pos', label: 'Model, pattern, source and capsule heights, range and aim', kind: 'text' },
      { id: 'peak', label: 'Peak, remaining margin and noise', kind: 'text' },
      { id: 'coverage', label: 'Strongest sector, weakest point and fallback', kind: 'text' },
      { id: 'approval', label: 'Approval and safe access still to verify', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The practice room’s points A, B and C, the equipment marks M1 and M2, the 1 m capsule and clap height and the double-range place are the lesson’s own; the extents of the source and equipment areas, the clearance bands, the way out and the low and standing source heights are drawing defaults.', dims: [] },
    { text: 'The venue outlines (a track start, gymnastics floor and vault, a boxing ring, a wrestling mat, judo) are typical layouts drawn at common dimensions, not read from any rulebook; only the wrestling area and its protection border come from the rules read, and judo carries no number at all.', dims: [] },
    { text: 'The headroom chain’s event sizes and each stage’s limit are an example, not a measurement of any equipment.', dims: [] },
  ],
  live: { wedges: [] },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every venue and event is different: get approval, listen, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: the practice room and its marks are the lesson’s own; the venue outlines, their routes and approved places are typical layouts; ranges and delays are calculated from the drawing; the headroom chain is an example. Each clear zone shown is a typical one, so check your event’s rules. The safety rules are firm: nothing goes into the performance space, into a route or onto the apparatus unless the event’s plan approves it. If you hear thunder, take shelter at once and wait 30 minutes after the last thunder.',
  copy: B15_COPY,
};
