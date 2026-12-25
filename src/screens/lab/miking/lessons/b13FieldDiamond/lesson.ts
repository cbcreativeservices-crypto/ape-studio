/**
 * B13 FIELD AND DIAMOND SPORTS — the lesson as DATA, written to the
 * 2026-10-07 journey (MEET IT and STARTING SETUPS given here). Words from the
 * owner's lesson (docs/labs/miking/source_text/B13-Field-and-Diamond-Sports-
 * Miking-Technique.txt; "L<n>" in comments only); research in
 * docs/labs/miking/field_diamond/; corrections in CORRECTIONS_LOG.md "Lab 7b ·
 * group 2" — institutional wording stripped (R-07: the lesson’s school words →
 * "you", "practice", "the safety observer"), brands, models,
 * leagues and rule numbers kept off the screen (R-08: "check your event’s
 * rules"), the lightning rule and the rain-cover caution kept as one card
 * (R-09), the IFAB locator recorded internally (B13-01). Owner ruling
 * 2026-10-04: suggested starting points, no sources, brands or badges on
 * screen. FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, LessonPages, MikingScenario, OrderTask, SetupTask, Symptom } from '../../engine/model/types.ts';
import { BRAND_REASON, polarityDelay, removeDelay } from '../shared/bowed/bowedItems.ts';
import { B13_MODEL } from './geometry.ts';
import { B13_ZONES } from './model.ts';
import { B13_COPY } from './copy.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet field and diamond sports from a microphone’s point of view: where the action is, what keeps a mic out of it, and how distance and angle change what a mic in an approved place picks up.',
    credit: { scenarios: ['fd.meet.1', 'fd.meet.2', 'fd.meet.3'], note: 'Answer the three checks on approval, range and angle, and what a mic cannot do.' },
    takeaway: 'The action is brief and always moving, and a mic may go only in an approved place. From there, distance and angle decide how much detail reaches it. No mic can zoom in on a sound.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real starting setups drawn on the field and the diamond — a perimeter shotgun, an action mic over a fixed ambience bed (the steady sound of the venue), a plate-area shotgun behind the backstop, an ambience pair, a tracked dish — then what to settle before any mic goes up.',
    credit: { scenarios: ['fd.set.1', 'fd.set.2', 'fd.set.3'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Start with a stable ambience bed and one main action zone, each mic in an approved place with its axis on a named zone. Add a channel only when testing shows a gap.',
  },
  microphone: {
    title: 'The pickup methods',
    goal: 'Choose a pickup method by what it contributes and what limits it — a perimeter shotgun, a parabolic dish, fixed ambience, an approved structure mic — not by a label or a brand.',
    credit: { scenarios: ['fd.mic.1', 'fd.mic.2', 'fd.mic.3', 'fd.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'Shotguns and dishes pick out one part of the action; fixed ambience mics keep a steady sound of the venue. Each one leaves a gap, and the plan names the mic that covers it.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and work the mic yourself on the practice field: move it along the crew strip, and change its height and its aim. See the range and the angle change as you aim at A, B and C.',
    credit: { scenarios: ['fd.place.1', 'fd.place.2', 'fd.place.3', 'fd.rec.2'], interactive: 'twoZones', note: 'Rest the mic in two different suggested starting points, each in an approved place, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'From one approved mark, the targets differ in range and angle: aim into a named zone, change one thing at a time, and never move into the offset to get closer.',
  },
  context: {
    title: 'Live checks',
    goal: 'Plan the coverage — which zones get useful detail, which only ambience, which nothing, and who takes each handoff — then check the headroom of the whole chain, stage by stage.',
    credit: { scenarios: ['fd.ctx.1', 'fd.ctx.2', 'fd.ctx.3', 'fd.rec.3'], interactive: 'liveChecks', note: 'Give every zone on the coverage map a fair tag AND set the chain’s gains so that every event has headroom, then answer the four checks.' },
    takeaway: 'Make a coverage map that shows its gaps and names each handoff, and check the gain chain at every stage. As a starting point, set the loudest safe rehearsal peak near −12 dBFS, with more margin when the event can surprise you.',
  },
  twoMic: {
    title: 'Two mics, one moving play',
    goal: 'An action mic at M and the ambience at E hear the same play at different times: watch the delay and the comb filtering change as the source walks from A to C, and see what polarity does and does not change.',
    credit: { scenarios: ['fd.two.1', 'fd.two.2', 'fd.two.3'], interactive: 'polarityVsDelay', note: 'Flip the second mic’s polarity both ways AND walk the source, then answer the three checks.' },
    takeaway: 'A delay set for one point is wrong at the next. Choose a dominant mic per zone or hand off smoothly, and check the sum in mono — polarity is not time alignment.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the aim, the range, the mount and the chain first — then reach for processing.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a practice session in order, choose and justify setups for two briefs, and say what would justify a second action mic.',
    credit: { scenarios: ['fd.prac.order', 'fd.prac.gain', 'fd.prac.setup1', 'fd.prac.setup2', 'fd.prac.3', 'fd.mix.1', 'fd.mix.2', 'fd.mix.3'], note: 'Put the session in order, answer the gain check, complete both briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real, approved practice.' },
    takeaway: 'To pass, use approved places, name the zones, keep an ambience bed, admit the gaps and plan the handoffs, and leave headroom in the chain. A bigger dish or a higher gain does not pass. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: fd.meet.* L9, L35, L52 · fd.set.*
 * L114, L118, L52 · fd.mic.* L35–L44, L48–L49 · fd.place.* L141–L144 ·
 * fd.ctx.* L104–L106, L51 · fd.two.* L108 · fd.prac.* / fd.mix.* L96, L143. */
const scenarios: MikingScenario[] = [
  {
    id: 'fd.meet.1',
    page: 'meet',
    prompt: 'At a real match, what decides where a mic may go?',
    options: ['The event’s approval for that exact spot', 'The spot with the clearest view of the play', 'A spot your media credential lets you reach'],
    correct: 'The event’s approval for that exact spot',
    explain: 'Each position, mount and cable route is approved by the event. A credential does not approve a mount, and a rule still applies even if someone at the venue likes the spot.',
    why: {
      'The spot with the clearest view of the play': 'A good view is not permission — the best view is often from a spot in play or on a route.',
      'A spot your media credential lets you reach': 'A credential lets you in; it does not approve a mount.',
    },
  },
  {
    id: 'fd.meet.2',
    page: 'meet',
    prompt: 'A shotgun at M is aimed at A (10 m ahead). The source moves to B (18.9 m, 32° left). What changes?',
    options: ['It is farther and well off the mic’s axis', 'It gets louder, because B is out to the side', 'Nothing, as long as the gain stays the same'],
    correct: 'It is farther and well off the mic’s axis',
    explain: 'A source farther away is quieter against the background. Off the axis the tone changes too, and the higher frequencies fade first. Re-aim, or let another mic cover B.',
    why: {
      'It gets louder, because B is out to the side': 'A source off the axis is picked up less, not more.',
      'Nothing, as long as the gain stays the same': 'The gain is the same; the distance and the angle are not.',
    },
  },
  {
    id: 'fd.meet.3',
    page: 'meet',
    prompt: 'Can a dish or a shotgun make a far target sound close?',
    options: ['It cannot: neither one zooms the sound', 'It can, if the gain is raised enough', 'It can, once the mic is aimed exactly'],
    correct: 'It cannot: neither one zooms the sound',
    explain: 'Directional mics favor what is on their axis; they do not bring it closer. Raising the gain raises the background too.',
    why: {
      'It can, if the gain is raised enough': 'Gain raises the target and the background together.',
      'It can, once the mic is aimed exactly': 'Aim helps the balance; it does not change the distance.',
    },
  },
  {
    id: 'fd.set.1',
    page: 'setups',
    prompt: 'You hear thunder during the practice. Where do you go?',
    options: ['A substantial building or a hard-topped car', 'Under the team dugout until it has passed', 'The open rain shelter by the field'],
    correct: 'A substantial building or a hard-topped car',
    explain: 'Shelter at once in a substantial building or a hard-topped vehicle — dugouts and open rain shelters are not safe. Leave the equipment, and wait 30 minutes after the last thunder.',
    why: {
      'Under the team dugout until it has passed': 'A dugout is not a safe lightning shelter.',
      'The open rain shelter by the field': 'An open rain shelter is not a safe lightning shelter.',
    },
  },
  {
    id: 'fd.set.2',
    page: 'setups',
    prompt: 'The best-sounding spot for the dish is inside the practice offset (the space between the field and the crew strip). What do you do?',
    options: ['Stay on the crew strip and turn within the arc', 'Step in for a moment while play is on the far side', 'Move in, as long as a spotter stands beside you'],
    correct: 'Stay on the crew strip and turn within the arc',
    explain: 'Nothing goes into the offset: the operator stays in the approved place and turns only inside the marked arc. A better angle never justifies an unapproved position.',
    why: {
      'Step in for a moment while play is on the far side': 'Play changes direction in a moment; the offset stays clear.',
      'Move in, as long as a spotter stands beside you': 'A spotter does not make an unapproved place approved.',
    },
  },
  {
    id: 'fd.set.3',
    page: 'setups',
    prompt: 'Why start with an ambience bed plus one action zone?',
    options: ['You add channels only when testing shows a gap', 'More fixed mics would only add feedback risk', 'A single action mic can cover the whole field well'],
    correct: 'You add channels only when testing shows a gap',
    explain: 'Start with a stable ambience source and one prioritized action zone; add a channel when testing shows a gap. Raising the gain does not fix a poor mic position.',
    why: {
      'More fixed mics would only add feedback risk': 'The action and ambience mics normally stay off the venue PA, so feedback is not the reason to start small.',
      'A single action mic can cover the whole field well': 'A mic pointed across the whole field does not pick up every part of it well.',
    },
  },
  {
    id: 'fd.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Someone wants to put a mic on a soccer goal’s net. Is that allowed?',
    options: ['Only with the competition’s approval', 'It is fine if the clip is small', 'Only with the referee’s nod on the day'],
    correct: 'Only with the competition’s approval',
    explain: 'Goals, nets and flagposts are part of the field of play. Some top events fit a small net camera, but only with the competition’s approval — never a referee’s nod or the crew’s call. A goal-area pickup needs its own approved place.',
    why: {
      'It is fine if the clip is small': 'Size does not matter: without the competition’s approval, nothing is attached.',
      'Only with the referee’s nod on the day': 'A referee’s nod does not approve a mount; the competition does.',
    },
  },
  {
    id: 'fd.mic.1',
    page: 'microphone',
    prompt: 'Below the upper mids, how does a short shotgun’s pickup compare with its capsule’s own?',
    options: ['About the same as the capsule alone', 'Far narrower than the capsule alone', 'Wider than the capsule on its own'],
    correct: 'About the same as the capsule alone',
    explain: 'Through the lows and mids the tube does little, so the shotgun picks up much like its capsule alone. At higher frequencies its pickup narrows. That is why its rejection depends on frequency, and why the tone changes off the axis.',
    why: {
      'Far narrower than the capsule alone': 'Only at higher frequencies does the tube narrow the pickup.',
      'Wider than the capsule on its own': 'The tube never widens the capsule’s pattern.',
    },
  },
  {
    id: 'fd.mic.2',
    page: 'microphone',
    prompt: 'Which capsule goes at a dish’s focus?',
    options: ['The one the dish’s maker specifies', 'A short shotgun, for the extra reach', 'A small cardioid that fits the mount'],
    correct: 'The one the dish’s maker specifies',
    explain: 'Use the capsule type, the focus point and the mount that the dish’s maker gives. Some dishes call for an omni. Do not assume that a shotgun belongs at the focus.',
    why: {
      'A short shotgun, for the extra reach': 'A dish is not made to hold a shotgun at its focus; follow the dish’s design.',
      'A small cardioid that fits the mount': 'A capsule can fit the mount and still be the wrong one. Follow the maker’s specification.',
    },
  },
  {
    id: 'fd.mic.3',
    page: 'microphone',
    prompt: 'What does a fixed ambience pair give that an action mic does not?',
    options: ['A steady sense of the venue', 'Sharper detail of each kick and call', 'Rejection of the PA from the sides'],
    correct: 'A steady sense of the venue',
    explain: 'Fixed ambience carries the venue and its audience through every play, but it isolates the action less.',
    why: {
      'Sharper detail of each kick and call': 'Detail is the action mics’ job.',
      'Rejection of the PA from the sides': 'A nearby PA can dominate an ambience pair.',
    },
  },
  {
    id: 'fd.place.1',
    page: 'placement',
    prompt: 'The target moves from A to C and the gain stays the same. What do you expect?',
    options: ['Less target against the same background', 'The same balance, only a bit quieter', 'More target, because C is straight ahead'],
    correct: 'Less target against the same background',
    explain: 'C is more than twice as far as A: its direct sound is weaker against the same background. Compare at similar monitoring loudness, so louder is not mistaken for better.',
    why: {
      'The same balance, only a bit quieter': 'The target drops; the background does not drop with it.',
      'More target, because C is straight ahead': 'Straight ahead keeps it on the axis; it is still much farther.',
    },
  },
  {
    id: 'fd.place.2',
    page: 'placement',
    prompt: 'You lower the shotgun from about 1.2 m to about 0.6 m. What else needs to change?',
    options: ['Re-aim the axis at the same source', 'Nothing: the aim carries over unchanged', 'Raise the gain to make up for the height'],
    correct: 'Re-aim the axis at the same source',
    explain: 'A new height is a new angle to the source: re-aim at the same target, keep the stand out of the sound’s path to the mic, and change one thing at a time.',
    why: {
      'Nothing: the aim carries over unchanged': 'With the mic lower, the old aim passes under the source, or hits the ground short of it.',
      'Raise the gain to make up for the height': 'Height changes the angle; re-aim before touching gain.',
    },
  },
  {
    id: 'fd.place.3',
    page: 'placement',
    prompt: 'The dish operator stands in a marked box. The dish is on the target, but turning any farther would leave the marked arc. What now?',
    options: ['Hand off to the fixed mic at the cue', 'Step out of the box for just that play', 'Lean out over the line to stay on target'],
    correct: 'Hand off to the fixed mic at the cue',
    explain: 'Stop at the arc’s edge and hand off at the rehearsed cue — to a fixed mic or the ambience. The operator stays in the assigned place.',
    why: {
      'Step out of the box for just that play': 'Leaving the box puts the operator in the way of play.',
      'Lean out over the line to stay on target': 'Leaning out still puts the dish into the playing space.',
    },
  },
  {
    id: 'fd.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · On the practice field, mark M stands 6 m back from the field’s edge. What is that distance?',
    options: ['The practice’s own layout, not a rule', 'The safe distance a sport’s rules set', 'The smallest distance a dish may work at'],
    correct: 'The practice’s own layout, not a rule',
    explain: 'It is a distance chosen just for this practice, and you may make it larger. A real event’s clearances come from its own rules and plan.',
    why: {
      'The safe distance a sport’s rules set': 'No sport’s rule is behind the 6 m.',
      'The smallest distance a dish may work at': 'It is not a dish limit; it is a training layout.',
    },
  },
  {
    id: 'fd.ctx.1',
    page: 'context',
    prompt: 'The converter’s meter looks fine, but the transmitter input clipped. What then?',
    options: ['The sound is already clipped', 'It is fine, as the meter shows', 'Lowering the fader will fix it'],
    correct: 'The sound is already clipped',
    explain: 'A clip upstream travels on: a later meter can look fine. Find the first overloaded stage and lower the gain there — the fader cannot undo it.',
    why: {
      'It is fine, as the meter shows': 'The last meter does not show an earlier clip.',
      'Lowering the fader will fix it': 'A low output fader does not undo upstream clipping.',
    },
  },
  {
    id: 'fd.ctx.2',
    page: 'context',
    prompt: 'As a starting point, where do you set the loudest safe rehearsal peak?',
    options: ['Near −12 dBFS, more margin if needed', 'Right at 0 dBFS, for the most signal', 'At −12 dBFS for the gentlest test clap'],
    correct: 'Near −12 dBFS, more margin if needed',
    explain: 'Set the loudest safe rehearsal peak near −12 dBFS at the digital input, with more margin when the event could be louder. This is a starting point, not a delivery standard.',
    why: {
      'Right at 0 dBFS, for the most signal': 'With the peak at 0 dBFS, the first louder sound clips.',
      'At −12 dBFS for the gentlest test clap': 'Set it on the loudest safe peak, not the gentlest.',
    },
  },
  {
    id: 'fd.ctx.3',
    page: 'context',
    prompt: 'On the coverage map, the near-left corner is outside the dish’s arc. How is it tagged?',
    options: ['Ambience only, its handoff noted', 'Useful detail, if the operator leans', 'Unavailable, so it needs no handoff'],
    correct: 'Ambience only, its handoff noted',
    explain: 'Be honest about what you cannot reach: mark it ambience only or unavailable, and name the source that covers it. Never step out of the arc to chase it.',
    why: {
      'Useful detail, if the operator leans': 'Leaning out of the arc means leaving the approved place.',
      'Unavailable, so it needs no handoff': 'Unavailable can be a fair tag — but the map still names what covers each zone.',
    },
  },
  {
    id: 'fd.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Where may a dish operator stand?',
    options: ['In the approved place, clear of routes', 'Wherever the view of the play is easiest', 'Inside the run-off, if it looks quiet'],
    correct: 'In the approved place, clear of routes',
    explain: 'The operator, the dish, its support and its cable stay in the approved place — out of the play, the run-off and every route.',
    why: {
      'Wherever the view of the play is easiest': 'A good view does not make a spot approved.',
      'Inside the run-off, if it looks quiet': 'The run-off belongs to the players, quiet or not.',
    },
  },
  {
    id: 'fd.two.1',
    page: 'twoMic',
    prompt: 'The source walks from A toward C. What happens to the delay between M and E?',
    options: ['It changes as the source moves', 'It stays fixed once it is set', 'It goes to zero at the far end'],
    correct: 'It changes as the source moves',
    explain: 'The paths to the two mics change differently as the source moves, so the arrival difference changes too. A delay set for one point is wrong at the next.',
    why: {
      'It stays fixed once it is set': 'The mics stay put; the source does not.',
      'It goes to zero at the far end': 'Only a source equally far from both mics reaches them at the same time.',
    },
  },
  polarityDelay('fd.two.2'),
  {
    id: 'fd.two.3',
    page: 'twoMic',
    prompt: 'Both action channels are open and the attack sounds doubled. What is a fair first move?',
    options: ['Pick a dominant mic for that zone', 'Flip one mic’s polarity and leave it', 'Add a fixed delay for the whole match'],
    correct: 'Pick a dominant mic for that zone',
    explain: 'Prefer one dominant zone mic or a controlled handoff; check the sum in mono. Polarity is not time alignment, and a fixed delay is right at one point only.',
    why: {
      'Flip one mic’s polarity and leave it': 'Flipping polarity turns the signal upside down; the doubled arrival stays.',
      'Add a fixed delay for the whole match': 'The play moves; a fixed delay fits one point.',
    },
  },
  {
    id: 'fd.prac.gain',
    page: 'practice',
    prompt: 'A quiet rehearsal peaks at −30 dBFS; the match will be far louder. What do you do?',
    options: ['Set the loudest safe peak near −12 dBFS', 'Turn it up until the quiet peak hits −6', 'Leave it, and normalize the files later'],
    correct: 'Set the loudest safe peak near −12 dBFS',
    explain: 'Use the nearest, loudest realistic sound you can make safely. Set the gain so that it peaks near −12 dBFS, and keep more margin for what the match adds. Never make a hazardous peak to test.',
    why: {
      'Turn it up until the quiet peak hits −6': 'If you set the gain on the quiet peak, the first loud one clips.',
      'Leave it, and normalize the files later': 'Normalizing later cannot fix a clip — or the noise of a gain set too low.',
    },
  },
  {
    id: 'fd.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second action mic?',
    options: ['A coverage gap found by testing', 'More channels make a bigger sound', 'The other crew has two of them'],
    correct: 'A coverage gap found by testing',
    explain: 'Add a channel to fill a gap you found by testing. Name the gap on the coverage map, with its handoff.',
    why: {
      'More channels make a bigger sound': 'More channels give you more overlap to manage, not a bigger sound.',
      'The other crew has two of them': 'Another crew’s plan solves a different problem.',
    },
  },
  {
    id: 'fd.mix.1',
    page: 'practice',
    prompt: 'Why is foul territory on a diamond marked “may be live”?',
    options: ['A ball can arrive there in play', 'It is where the crew may set up', 'Only the umpire may walk there'],
    correct: 'A ball can arrive there in play',
    explain: 'Foul territory can still be live: fielders chase foul pop-ups there, and throws can land there. Check the park’s ground rules and every possible ball path.',
    why: {
      'It is where the crew may set up': 'Crew positions are approved separately — foul territory can be live.',
      'Only the umpire may walk there': 'It is about the ball, not who walks there.',
    },
  },
  removeDelay('fd.mix.2'),
  {
    id: 'fd.mix.3',
    page: 'practice',
    prompt: 'The shotgun is lowered to about 0.6 m. What is a fair concern?',
    options: ['It is easier to hit and picks up grass noise', 'It can no longer hear the target at all', 'It becomes a boundary mic at that height'],
    correct: 'It is easier to hit and picks up grass noise',
    explain: 'A low mic is easier to hit and can pick up splashes or grass noise; it may also bring out shoe and ball detail. The height is something to try, not a rule.',
    why: {
      'It can no longer hear the target at all': 'Re-aimed, it still hears the target — from a new angle.',
      'It becomes a boundary mic at that height': 'A boundary mic needs its capsule at a large hard surface.',
    },
  },
];

const symptoms: Symptom[] = [
  {
    id: 'fd.sym.thin',
    observation: 'The action sounds thin and distant',
    firstChecks: 'Is the axis on the target? Is the range what you think? Is the dish element at its focus?',
    options: ['Check the aim, the range and the focus', 'Boost the low end to restore the body', 'Turn the gain up until it sounds close'],
    correct: 'Check the aim, the range and the focus',
    explain: 'Off the axis or off the focus, the high-frequency detail fades first; too far away, the action is lost under the background. Fix the placement; gain raises the background too.',
    why: {
      'Boost the low end to restore the body': 'EQ cannot restore what the placement lost.',
      'Turn the gain up until it sounds close': 'Gain raises the background with the target.',
    },
  },
  {
    id: 'fd.sym.crowd',
    observation: 'One nearby spectator dominates the ambience',
    firstChecks: 'Is the pair at a place that represents the listening side? Is one voice or loudspeaker close to it?',
    options: ['Move the pair to an approved quieter spot', 'Turn the whole ambience bed down to zero', 'Point the action mic at the crowd instead'],
    correct: 'Move the pair to an approved quieter spot',
    explain: 'Choose an approved, protected place where no single spectator or loudspeaker dominates.',
    why: {
      'Turn the whole ambience bed down to zero': 'Then the steady sound of the venue is gone too.',
      'Point the action mic at the crowd instead': 'The action mic’s job is the action.',
    },
  },
  {
    id: 'fd.sym.clip',
    observation: 'Peaks distort, though the output fader is low',
    firstChecks: 'Which stage overloads first: the capsule, the transmitter, the preamp, the converter?',
    options: ['Find the first stage that overloads', 'Lower the output fader a little further', 'Add a high-pass filter after the mixer'],
    correct: 'Find the first stage that overloads',
    explain: 'A clip upstream travels on; the fader only scales what already happened. Lower the gain at the first overloaded stage.',
    why: {
      'Lower the output fader a little further': 'A low output fader does not undo upstream clipping.',
      'Add a high-pass filter after the mixer': 'A filter cannot repair clipped audio.',
    },
  },
  {
    id: 'fd.sym.double',
    observation: 'A doubled attack with both action mics open',
    firstChecks: 'Do two mics hear the same transient at different times? Which one is dominant for this zone?',
    options: ['Pick one mic per zone, or hand off', 'Flip one mic’s polarity and leave it flipped', 'Set one fixed delay and leave it there'],
    correct: 'Pick one mic per zone, or hand off',
    explain: 'Two arrivals of one transient make a double attack or a hollow tone. Prefer a dominant zone mic or a controlled handoff; a fixed delay fits one point only.',
    why: {
      'Flip one mic’s polarity and leave it flipped': 'Flipping polarity turns the signal upside down; the two arrivals stay.',
      'Set one fixed delay and leave it there': 'The play moves; the delay that fits changes.',
    },
  },
  {
    id: 'fd.sym.wind',
    observation: 'Rumble and wind noise on the perimeter shotgun',
    firstChecks: 'Are the basket and fur fitted? Is the suspension working, the cable clear of it?',
    options: ['Check the windshield and its mount', 'Cut all the low end with a deep filter', 'Tape over the slots in the tube'],
    correct: 'Check the windshield and its mount',
    explain: 'Fit the basket and fur, keep the suspension working and the cable off it. Never tape over the tube’s slots — that changes the mic.',
    why: {
      'Cut all the low end with a deep filter': 'A deep cut removes the action’s body and leaves the cause.',
      'Tape over the slots in the tube': 'Covering the slots changes how the shotgun works.',
    },
  },
  {
    id: 'fd.sym.struck',
    observation: 'A perimeter mic was struck by the ball',
    firstChecks: 'Mute or withdraw it. Who can order withdrawal? When is there authorized safe access?',
    options: ['Mute it; inspect only during safe access', 'Walk out and fix it at the next stoppage', 'Leave it on and raise the other mics'],
    correct: 'Mute it; inspect only during safe access',
    explain: 'Its aim, mount and tone may have changed: mute or withdraw it, and inspect only during authorized safe access. A stoppage does not open the field to crew.',
    why: {
      'Walk out and fix it at the next stoppage': 'A stoppage does not authorize entering the field.',
      'Leave it on and raise the other mics': 'A moved mic may now point anywhere — mute it.',
    },
  },
];

const orderTasks: OrderTask[] = [
  {
    id: 'fd.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of the practice session in the order you would do them.',
    steps: [
      { text: 'Confirm the rules, the approving person and each mark', early: 'Approval comes first.' },
      { text: 'Draw the no-entry areas, the arc, the camera, the PA and the way out', early: 'The plan comes before the equipment.' },
      { text: 'Build three feeds: a shotgun, the dish, the ambience', early: 'Build the feeds once the plan is drawn.' },
      { text: 'Set each gain on the loudest safe peak; log height, range, aim', early: 'Gain comes once the feeds are built.' },
      { text: 'Compare A, then B and C, then 10° and 20° off the axis', early: 'Compare once the gains are set and logged.' },
      { text: 'Rehearse the walk from A to C and the handoff', early: 'The moving source comes after the fixed comparisons.' },
      { text: 'Rehearse a failure, then say which gap remains', early: 'The failure drill comes last.' },
    ],
    explain: 'A sensible order: approval, the plan, the feeds, the gain, the comparisons, the movement, the failure drill. With phantom power, mute first and follow each item’s manual.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'fd.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A local soccer match: one operator, three channels, and the goal-area position refused.',
    setups: [
      { id: 'a', label: 'Fixed perimeter mics aimed into the near and goal sectors, plus ambience', ok: true, power: 'phantom', feedback: 'A suggested start: fixed mics on overlapping sectors, with an ambience bed under them. The goal sounds will stand out less.' },
      { id: 'b', label: 'A dish from an approved place, plus a fixed ambience pair', ok: true, power: 'phantom', feedback: 'A suggested start, where the operator stays clear of officials, players and cameras.' },
      { id: 'c', label: 'A mic clipped to the goal net for the goalmouth', ok: false, power: 'phantom', feedback: 'The goal area was refused here. Nothing goes on a goal, net or flagpost without the competition’s approval.' },
      { id: 'd', label: 'The operator follows play along the sideline', ok: false, power: 'phantom', feedback: 'That is the officials’ and players’ space: stay in the approved place.' },
      { id: 'e', label: 'One shotgun aimed broadly at the whole pitch', ok: false, power: 'phantom', feedback: 'Aim into a named sector; one mic pointed across the whole field does not cover it well.' },
    ],
    reasons: [
      { id: 'r.approved', label: 'Each mic stands in an approved place', role: 'required', feedback: 'Say where each mic is approved to be.' },
      { id: 'r.bed', label: 'The ambience carries what the action mics miss', role: 'required', feedback: 'Say what covers the gaps.' },
      { id: 'r.overlap', label: 'The sectors overlap a little', role: 'optional', feedback: 'A fair reason — check the overlap in mono.' },
      BRAND_REASON('soccer pitch'),
      { id: 'r.gain', label: 'More gain makes up for the distance', role: 'wrong', feedback: 'Gain raises the background too; it does not repair placement.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: approved places, named sectors, an ambience bed under them, and no mic in the refused goal area.',
  },
  {
    id: 'fd.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A baseball broadcast: bat contact wanted, with the backstop screening and foul territory to respect.',
    setups: [
      { id: 'a', label: 'A plate-area shotgun behind the backstop, plus ambience', ok: true, power: 'phantom', feedback: 'A suggested start: keep the capsule and its support entirely on the protected side of the screen.' },
      { id: 'b', label: 'A dish in a protected place, aimed before the pitch', ok: true, power: 'phantom', feedback: 'A suggested start: aim at the plate before the pitch, and hand off after contact.' },
      { id: 'c', label: 'A mic pushed through the netting toward the plate', ok: false, power: 'phantom', feedback: 'Never pass equipment through screening into live-ball space.' },
      { id: 'd', label: 'A stand in foul territory near first base', ok: false, power: 'phantom', feedback: 'Foul territory can be live: balls and throws arrive there.' },
      { id: 'e', label: 'Swing the dish after contact to catch the bat', ok: false, power: 'phantom', feedback: 'The bat’s transient has gone by then: aim at the plate before the pitch.' },
    ],
    reasons: [
      { id: 'r.protected', label: 'The mic and its support stay on the protected side', role: 'required', feedback: 'Say how it stays out of live-ball space.' },
      { id: 'r.both', label: 'Tested with left- and right-handed batters and with the catcher', role: 'required', feedback: 'Say what you test.' },
      { id: 'r.amb', label: 'A separate ambience source keeps the atmosphere', role: 'optional', feedback: 'A fair reason.' },
      BRAND_REASON('baseball broadcast'),
      { id: 'r.close', label: 'Closer is always better for bat contact', role: 'wrong', feedback: 'Closer can mean live-ball space; the protected place comes first.' },
    ],
    explain: 'Two setups pass. What counts is the reasoning: a mic on the protected side, the plate chosen before the pitch, both batters’ sides tested, and the atmosphere kept.',
  },
];

const predictions: Lesson['predictions'] = {
  meet: { prompt: 'Before you look: from the mark M, which target’s direct sound will be the weakest?', options: ['C, the farthest', 'B, off to the left', 'All three the same'], after: 'Now step through TARGET.' },
  microphone: { prompt: 'Which method gives the steadiest sense of the venue?', options: ['The fixed ambience pair', 'The tracked dish', 'The perimeter shotgun'], after: 'Now step through each METHOD.' },
  placement: { prompt: 'Predict: you lower the shotgun to about 0.6 m. What else do you change?', options: ['The aim', 'The gain', 'Nothing'], after: 'Rest the mic in two different blue starting points and read what each one suggests.' },
  context: { prompt: 'The converter reads −6 dBFS on the loudest peak. Is the chain safe?', options: ['It may not be', 'It is safe', 'Only with a low fader'], after: 'Now find the first overloaded stage.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then use WALK to move the sound.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'meet',
    prompt: 'At a match, what decides whether a mic may go in a certain spot?',
    options: ['The event’s approval for that spot', 'A clear view of the play from it', 'Your media credential for the venue'],
    correct: 'The event’s approval for that spot',
    explain: 'Each position, mount and cable route is approved by the event; a credential does not approve a mount.',
    why: { 'A clear view of the play from it': 'A good view does not give you permission.', 'Your media credential for the venue': 'A credential lets you in; it does not approve a mount.' },
  },
  {
    id: 'q.2',
    covers: 'meet',
    prompt: 'A target moves from 10 m to 20 m from the mic. About how much weaker is its direct sound?',
    options: ['About 6 dB weaker', 'About 20 dB weaker', 'No change at all'],
    correct: 'About 6 dB weaker',
    explain: 'In the open, twice the distance means about 6 dB less direct sound, while the background stays the same.',
    why: { 'About 20 dB weaker': 'Doubling the distance costs about 6 dB, not 20.', 'No change at all': 'Distance always changes the level of the direct sound, even when the gain stays the same.' },
  },
  {
    id: 'q.3',
    covers: 'meet',
    prompt: 'How does a shotgun’s rejection behave?',
    options: ['It changes with frequency and angle', 'It is the same at all frequencies', 'It is strongest for the lowest notes'],
    correct: 'It changes with frequency and angle',
    explain: 'Through the lows and mids it picks up much like its capsule alone. At higher frequencies its pickup narrows, so rejection and tone change with frequency and angle.',
    why: { 'It is the same at all frequencies': 'The tube matters only at higher frequencies.', 'It is strongest for the lowest notes': 'The lows are where the tube does least.' },
  },
  {
    id: 'q.4',
    covers: 'setups',
    critical: true,
    prompt: 'You hear thunder at the practice field. Where is safe?',
    options: ['A substantial building or hard-topped car', 'The dugout beside the practice field', 'An open rain shelter by the crew strip'],
    correct: 'A substantial building or hard-topped car',
    explain: 'Shelter at once; dugouts and open rain shelters are not safe. Wait 30 minutes after the last thunder.',
    why: { 'The dugout beside the practice field': 'A dugout is not a safe lightning shelter.', 'An open rain shelter by the crew strip': 'An open shelter is not a safe lightning shelter.' },
  },
  {
    id: 'q.5',
    covers: 'setups',
    critical: true,
    prompt: 'A dish operator stands in a marked box. The play leaves the dish’s marked arc. What does the operator do?',
    options: ['Hand off, and stay in the box', 'Step out of the box for a moment', 'Lean past the line to stay on target'],
    correct: 'Hand off, and stay in the box',
    explain: 'The operator stays in the approved place and hands off at the rehearsed cue.',
    why: { 'Step out of the box for a moment': 'Leaving the box puts the operator in the way of play.', 'Lean past the line to stay on target': 'The dish then reaches into the playing space.' },
  },
  {
    id: 'q.6',
    covers: 'setups',
    prompt: 'Why keep commentary, action and ambience on separate channels?',
    options: ['Each can be balanced on its own', 'It halves the risk of feedback', 'The rules ask for three channels'],
    correct: 'Each can be balanced on its own',
    explain: 'Independent channels let each sound be balanced, muted or handed off on its own.',
    why: { 'It halves the risk of feedback': 'Separate channels do not change feedback. It depends on what each open mic hears from the speakers, and how many mics are open.', 'The rules ask for three channels': 'It is a production choice, not a rule.' },
  },
];

export const B13_LESSON: Lesson = {
  id: 'B13',
  labId: 'broadcast',
  title: 'Field and Diamond Sports',
  subtitle: 'From an approved place: a perimeter shotgun aimed at one zone, a dish that follows the action, a fixed ambience bed — and a coverage map that shows the gaps',
  noun: { one: 'field', many: 'fields', about: 'miking action at field and diamond sports', subject: 'the field' },
  model: B13_MODEL,
  micTypeIds: ['shotgunShort', 'spDish', 'arrCard'],
  zones: B13_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Action sound at field and diamond sports — kicks, contact, calls, bat and glove — picked up without putting a mic, a stand or an operator in the path of play. The sports here are American football, soccer, rugby union, baseball and softball.', src: 'LESSON-B13' },
    { title: 'APPROVAL FIRST', text: 'At a real event the usable places come from the event’s approval, not from the best view. A credential does not approve a mount; a sport’s rule still applies even if someone at the venue likes the spot.', src: 'LESSON-B13' },
    { title: 'THE METHODS', text: 'Shotgun mics in approved places at the edge of the field aim into named zones. A parabolic dish turns to follow distant action. Fixed ambience mics keep a steady sound of the venue. Each one covers some zones and hands off the rest. Commentary, interviews and players’ mics are separate sources.', src: 'LESSON-B13' },
    { title: 'THE PRACTICE FIELD', text: 'Here you practice on an inactive training field: a 30 × 20 m rectangle with three targets inside it, and a mark outside it where you compare mics. These are suggested starting points — experimentation is encouraged; your ears and the venue decide.', src: 'LESSON-B13' },
  ],
  sound: {
    stages: [
      { title: 'Brief and moving', text: 'Kicks, contact and calls are short, and they move. A mic aimed at one zone hears the next zone farther away and off its axis.' },
      { title: 'Distance and angle', text: 'Farther means weaker against the background; off the axis a directional mic’s tone changes, the higher frequencies first. No mic zooms.' },
      { title: 'Everything else', text: 'The crowd, the PA, benches and officials sound too. A mic hears whatever sits on its axis — the crowd beyond the player included.' },
    ],
    attack: 'Bat contact, a kick, a glove — short transients, the clearest cue of where the action is.',
    body: 'The crowd and the venue — the continuous bed under every play.',
    head: { diameterMm: 0, rods: 0, label: 'the practice field', strikeSrc: 'LESSON-B13' },
  },
  setting: {
    items: [
      { id: 'crowd', label: 'the crowd and nearby spectators', short: 'CROWD', note: 'Crowd sound reaches every mic. Put the loudest sector off a shotgun’s axis where an approved angle allows; one nearby spectator can dominate an ambience pair.', prov: { kind: 'illustrative', reason: 'the lesson L46, L49' }, tag: 'SPILL', scene: 'all' },
      { id: 'pa', label: 'the venue PA', short: 'PA', note: 'Announcements and music arrive from the loudspeakers. Keep the PA off the axis where you can, and keep the broadcast’s action and ambience mics out of the PA’s own feed.', prov: { kind: 'illustrative', reason: 'the lesson L46, L110' }, tag: 'SPILL', scene: 'all' },
      { id: 'bench', label: 'benches, officials and crews', short: 'PEOPLE', note: 'They block the view and the sound, and their routes are never a place for a stand or a cable. Tactical speech you can hear clearly is not automatically cleared for broadcast.', prov: { kind: 'illustrative', reason: 'the lesson L55, L66' }, tag: 'IN THE WAY', scene: 'all' },
      { id: 'camera', label: 'the cameras', short: 'CAMERAS', note: 'A mic hidden from one camera may sit in another’s frame. Camera positions are assigned to the camera crew; they are not open spots for a mic.', prov: { kind: 'illustrative', reason: 'the lesson L113' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'ball', label: 'the ball', short: 'THE BALL', note: 'A low or close mic can be struck. Foul territory can be live; nothing goes through screening into live-ball space.', prov: { kind: 'illustrative', reason: 'the lesson L47, L94–L96' }, tag: 'STRIKE RISK', scene: 'all' },
      { id: 'weather', label: 'wind and rain', short: 'WEATHER', note: 'Use a basket and fur (the wind protection) with a working suspension, and keep the cable clear of the suspension. Never tape over a shotgun’s slots. A windscreen is not waterproof.', prov: { kind: 'illustrative', reason: 'the lesson L112–L113' }, tag: 'WIND', scene: 'all' },
    ],
    stage: 'Commentary, action and ambience stay on separate channels, each controllable on its own; the action and ambience mics normally stay out of the venue PA and out of the team and officials’ communications. After camera cuts and replays, check that the action sound still matches the picture in the program that goes out.',
    studio: 'A quiet practice lets you repeat each sound and change one thing at a time. But it never proves how well a mic will isolate the action in a stadium: a match adds peaks, crowd and PA spill, camera cuts and restricted movement.',
  },
  diagnostic,
  practice: {
    task: 'Put a practice session in order, choose and justify setups for a soccer match and a baseball broadcast, and say what would justify a second action mic. If you have approval to work at a real practice, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'event', label: 'Event or layout, rules and approving person', kind: 'text' },
      { id: 'target', label: 'Target sound and intended perspective', kind: 'text' },
      { id: 'method', label: 'Method', kind: 'choice', choices: ['perimeter shotgun', 'parabolic dish', 'fixed ambience', 'approved structure mic', 'other'] },
      { id: 'pos', label: 'Position, range, height and aim', kind: 'text' },
      { id: 'balance', label: 'Detail against background, and tone', kind: 'text' },
      { id: 'peak', label: 'Peak, headroom and fallback', kind: 'text' },
      { id: 'coverage', label: 'Coverage map and handoffs', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The practice field (30 × 20 m), the mark M (15, −6), the targets A, B and C and the shotgun’s two heights are the lesson’s own; the crew strip, the ambience mark E, the crowd mark, the camera, the cable route, the way out and the turn arc are drawing defaults.', dims: [] },
    { text: 'The targets stand at a talker’s mouth height (1.55 m), the dish’s axis at 1.3 m and the ambience at 1.5 m — drawing defaults; the lesson asks you to measure the slant range to the real source height.', dims: [] },
    { text: 'The sport outlines (fields, diamonds, run-off, routes, approved places, cameras, crowds) are typical layouts drawn at common dimensions — not read from any rulebook; only the rugby perimeter and the soccer no-attaching rule come from the rules read.', dims: [] },
    { text: 'The headroom chain’s event sizes and each stage’s limit are an example, not a measurement of any equipment.', dims: [] },
    { text: 'The dish is drawn from derived dimensions (a 660 mm rim); its pattern is not drawn as a lobe.', dims: [] },
  ],
  live: { wedges: [] },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every venue and event is different: get approval, listen, experiment, and trust your ears and the venue. The lab is silent and draws a simplified picture: the practice field and its marks are the lesson’s own; the sport outlines, the crew strip, the ambience mark and the camera are typical layouts; ranges and delays are calculated from the drawing; the headroom chain is an example. A sport’s clear zone is typical — check your event’s rules. The safety rules are not suggestions: always keep the crew and its gear out of the play, the run-off and every route; with thunder, shelter at once — dugouts and open rain shelters are not safe — and wait 30 minutes after the last thunder.',
  copy: B13_COPY,
};
