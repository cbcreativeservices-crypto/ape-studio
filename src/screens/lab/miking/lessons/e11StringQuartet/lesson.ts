/**
 * E11 STRING QUARTETS AND LARGER STRING SECTIONS — the lesson as DATA (the
 * 2026-10-07 journey). Words from the owner's lesson (docs/labs/miking/
 * source_text/String-Quartets-and-Larger-String-Sections-Miking-Technique.txt;
 * "L<n>" in comments only); research in docs/labs/miking/string_section/,
 * full_orchestra/SOURCES.md §A and the bowed family (Lab 4); corrections
 * E11-* in CORRECTIONS_LOG.md (the stale cross-reference names both
 * ensemble lessons). Suggested starting points; FULLY SILENT.
 */
import type { DiagnosticItem, LessonPages, MikingScenario, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { EnsembleLesson } from '../shared/ensemble/ensembleData.ts';
import { abHole, BRAND_REASON, ensembleWords, hearingCheck, msMono, noThreeToOne, ortfFixed, PAIR_REASON, POWER_REASON, riggingDiag, SAFE_REASON, SPOTS_REASON, supportFirst, supportNeed } from '../shared/ensemble/ensembleItems.ts';
import { E11_MODEL, E11_PLACE, E11_SETUPS, E11_WEDGES, E11_ZONES, Q_C } from './geometry.ts';

const pages: LessonPages = {
  meet: {
    title: 'Meet it — where the sound comes from',
    goal: 'Meet the string quartet in brief — two violins, viola and cello, and the larger sections they grow into — and see where each instrument’s sound leaves it.',
    credit: { scenarios: ['sq.meet.1', 'sq.meet.2', 'sq.meet.3'], note: 'Answer the three checks on where the sound comes from.' },
    takeaway: 'A bowed instrument is a large, complex sound source: the body, the strings and the bow all make the sound together, and the room adds to it. A mic close in hears one part of the instrument; a little farther away, it hears the whole instrument and the quartet blended.',
  },
  setups: {
    title: 'Starting setups',
    goal: 'See real setups drawn on the stage. For the quartet, see an X/Y, a 17 cm and a spaced pair in front, a pair with one support mic, and four close mics. For larger sections, see a pair over the podium and section supports. Then learn what to settle before any mic goes up.',
    credit: { scenarios: ['sq.set.1', 'sq.set.2', 'sq.hear'], interactive: 'setupsSeen', note: 'Look at every main setup on the drawing, and answer the three checks.' },
    takeaway: 'Seat the group as the players prefer; hear their full range of playing before you change any equipment. Start with a central pair in front of and above them; support mics come after, one at a time.',
  },
  microphone: {
    title: 'Choose the microphones',
    goal: 'Compare X/Y, the 17 cm pair, a spaced pair and M/S for a quartet — and choose a spot or a close mic by its pattern and its mount.',
    credit: { scenarios: ['sq.mic.1', 'sq.ortf', 'sq.ms', 'sq.mic.2', 'sq.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Use low-noise mics with a suitable frequency response for the main pair. The angle between the two mics is not the recording angle. Keep each method’s spacing and angle, and move the whole pair together.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start from a setup and move the main pair yourself — height and distance separately — and see how the cello, the first violin and the inner voices (second violin and viola) change.',
    credit: { scenarios: ['sq.place.1', 'sq.place.2', 'sq.31', 'sq.rec.2'], interactive: 'twoZones', note: 'Rest the pair’s center, clear of the players, in two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'Moving closer tends to give more direct sound but favors the front players; moving farther back brings more room and less clarity. Change height and distance separately, at matched level.',
  },
  context: {
    title: 'Quiet hall or loud stage',
    goal: 'Turn the cello spot until its rejection (where it hears least) faces a monitor. Then adapt the plan for a quiet hall and a loud band stage.',
    credit: { scenarios: ['sq.ctx.1', 'sq.ctx.2', 'sq.ctx.studio', 'sq.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: turn the cello spot (or change its pattern) until its rejection faces the monitor. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'A quiet hall may need little or no reinforcement; a band stage may need close directional mics. Move loud sources away from the strings, use each mic’s real polar diagram to place the wedges, and keep the recording mix separate from the PA mix.',
  },
  twoMic: {
    title: 'Main pair and a spot',
    goal: 'The main pair and the cello spot: see how much earlier the spot hears the cello and what polarity does and does not change, then judge the sum in mono.',
    credit: { scenarios: ['sq.first', 'sq.two.1', 'sq.two.2'], interactive: 'polarityVsDelay', note: 'Flip mic B’s polarity both ways AND move a mic so the delay changes, then answer the three checks.' },
    takeaway: 'To estimate a spot’s delay, divide the path difference (how much farther the player’s sound travels to the main pair than to the spot) by the speed of sound. That estimate fits one player, not a whole section. Turning the spot down or moving it often works better than aligning everything electronically.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each observation to the first checks and the adjustment to try.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all seven observations (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check placement and the players first: the pair’s distance, angle and spacing, the spots’ level, the room and the monitors. EQ comes after that. Stop and refit any mount that touches a bow.',
  },
  practice: {
    title: 'Practice',
    goal: 'Put a quartet setup in order, choose and justify a setup for each of two briefs, and say when a support mic is worth adding.',
    credit: { scenarios: ['sq.prac.order', 'sq.prac.gain', 'sq.prac.setup1', 'sq.prac.setup2', 'sq.prac.3', 'sq.hole', 'sq.need', 'sq.first2'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional.' },
    takeaway: 'Sketch the seating, hear the range of playing, build a main pair and change one thing at a time, add one support mic only for a musical line that needs it, and keep the bows clear of cables and stands.',
  },
};

/* THE CHECKS. Lesson refs (comments only): meet L7–L9 · set L8–L9 · mic L11–L34 · place L9, L32 · ctx L47–L52 · two L53–L55 · prac L85–L92. */
const scenarios: MikingScenario[] = [
  {
    id: 'sq.meet.1',
    page: 'meet',
    prompt: 'Where does a violin’s sound leave the instrument?',
    options: ['The whole body, driven by the strings', 'Only the two f-holes, and nowhere else', 'Only the scroll at the far end'],
    correct: 'The whole body, driven by the strings',
    explain: 'The whole body radiates (gives off sound), driven by the strings and the bow, so it is a large, complex source. A close mic hears mostly the part nearest to it; a mic a little farther away hears the whole instrument.',
    why: {
      'Only the two f-holes, and nowhere else': 'The f-holes are one part; the top and back plates radiate too.',
      'Only the scroll at the far end': 'The scroll is the tuning end; the body does the radiating.',
    },
  },
  {
    id: 'sq.meet.2',
    page: 'meet',
    prompt: 'Why can a close mic favor attack over the blended sound?',
    options: ['It is near the bow and one part of the body', 'Close mics are tuned for the higher pitches', 'The players play harder for the close mics'],
    correct: 'It is near the bow and one part of the body',
    explain: 'Close in, the mic mostly hears the bow on the string and the nearest part of the body. You get more attack and separation, and less of the blended sound.',
    why: {
      'Close mics are tuned for the higher pitches': 'Mics are not tuned to pitches; distance changes what they hear.',
      'The players play harder for the close mics': 'The playing is the same; only what the mic hears changes.',
    },
  },
  {
    id: 'sq.meet.3',
    page: 'meet',
    prompt: 'You find a place in the room where the quartet sounds great to you. What do you do next?',
    options: ['Check it through the actual mics', 'Mark it as the right place for the pair', 'Put the mics exactly at your ear height'],
    correct: 'Check it through the actual mics',
    explain: 'Your ears can focus on one sound and ignore others; a mic cannot. Check a good listening position through the actual mics.',
    why: {
      'Mark it as the right place for the pair': 'A good seat is not proof of a good mic position.',
      'Put the mics exactly at your ear height': 'Matching your ear height is not enough. Mics cannot focus on one sound the way your ears do, so listen through them.',
    },
  },
  {
    id: 'sq.set.1',
    page: 'setups',
    prompt: 'Before you set up any equipment, what do you ask the quartet for?',
    options: ['Their full range, from soft notes to accents', 'A single loud chord to set the input gain', 'To sit in a straight line facing the mics'],
    correct: 'Their full range, from soft notes to accents',
    explain: 'Ask to hear sustained soft notes, a strong accent, pizzicato (plucked notes), low cello notes and passages where the inner voices matter. Add tremolo, harmonics or mutes if the music uses them. Note the balance before you change anything.',
    why: {
      'A single loud chord to set the input gain': 'One chord shows one moment; you need the whole range.',
      'To sit in a straight line facing the mics': 'Seat them as they prefer: eye contact comes first.',
    },
  },
  {
    id: 'sq.set.2',
    page: 'setups',
    prompt: 'You put a clip mic on a violin. What do you check before the player starts?',
    options: ['The bow’s sweep, cable slack, the player’s OK', 'Only that the clip holds tight on the rib', 'That it sits right on top of the bridge itself'],
    correct: 'The bow’s sweep, cable slack, the player’s OK',
    explain: 'Use a mount made for the instrument, with the player’s approval: check the full bow sweep, the left hand’s travel, chair movement and cable slack. No adhesive on varnish, no cable pulling on the instrument.',
    why: {
      'Only that the clip holds tight on the rib': 'Tight is not enough: the bow, the hand and the cable must stay clear.',
      'That it sits right on top of the bridge itself': 'Not on top of the bridge: use a mount made for the instrument, and no adhesive on the varnish.',
    },
  },
  hearingCheck('sq', 'setups', 'a loud band stage'),
  {
    id: 'sq.mic.1',
    page: 'microphone',
    prompt: 'Which main pair has the least time difference between its two mics?',
    options: ['A coincident X/Y pair', 'A 17 cm, 110° cardioid pair', 'A spaced omni pair'],
    correct: 'A coincident X/Y pair',
    explain: 'With the capsules together, each player’s sound reaches both mics at almost the same time. That gives a clear stereo image and a dependable mono sum.',
    why: {
      'A 17 cm, 110° cardioid pair': 'The 17 cm of spacing adds a small time difference on top of the level difference between the mics.',
      'A spaced omni pair': 'Its stereo image comes mainly from time differences between the two spaced mics.',
    },
  },
  ortfFixed('sq', 'microphone'),
  msMono('sq', 'microphone'),
  {
    id: 'sq.mic.2',
    page: 'microphone',
    prompt: 'How does the 110° angle between the 17 cm pair’s mics relate to its recording angle?',
    options: ['They differ: the recording angle is 95°', 'They match: both angles are the same 110°', 'They match once the pair faces the group'],
    correct: 'They differ: the recording angle is 95°',
    explain: 'The capsules are 110° apart; the recording angle — how wide the group should appear from the pair — is 95°. Move the pair until the quartet fits inside that angle.',
    why: {
      'They match: both angles are the same 110°': 'The axes’ angle and the recording angle are different things.',
      'They match once the pair faces the group': 'Aiming moves the coverage; it does not change the two angles.',
    },
  },
  {
    id: 'sq.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Why might a mic close to a cello sound boomy?',
    options: ['Proximity and the f-hole’s local resonance', 'The cello plays louder near a microphone', 'Close mics hear only the higher strings well'],
    correct: 'Proximity and the f-hole’s local resonance',
    explain: 'Close in, a directional mic adds proximity effect and favors the resonances of the nearest part of the body, especially near an f-hole. Let the mic hear more of the cello before you try a low cut.',
    why: {
      'The cello plays louder near a microphone': 'The cello does not change; what the mic hears does.',
      'Close mics hear only the higher strings well': 'A close mic hears plenty of low end — often too much.',
    },
  },
  {
    id: 'sq.place.1',
    page: 'placement',
    prompt: 'The first violin dominates the pair. What do you change first?',
    options: ['Move or angle the main pair', 'Add a spot on the second violin', 'Ask the first violin to play less'],
    correct: 'Move or angle the main pair',
    explain: 'First check the pair’s distance, its angle and the seating. Move the pair to even out the balance, or work on the balance with the players, before you add any spot.',
    why: {
      'Add a spot on the second violin': 'A spot adds overlap; the pair’s placement is the cause.',
      'Ask the first violin to play less': 'How loud each player plays is a musical choice; start with the pair’s position.',
    },
  },
  {
    id: 'sq.place.2',
    page: 'placement',
    prompt: 'You move the pair closer to the quartet. What tends to change?',
    options: ['More direct sound; the front players favored', 'More room and a softer, blended attack', 'Nothing at all until the pair turns to face them'],
    correct: 'More direct sound; the front players favored',
    explain: 'Moving closer generally gives more direct sound but may favor the front players. Moving back brings in more of the room and can reduce clarity.',
    why: {
      'More room and a softer, blended attack': 'That is what moving back tends to do.',
      'Nothing at all until the pair turns to face them': 'Distance alone changes the balance and the room.',
    },
  },
  noThreeToOne('sq', 'placement'),
  {
    id: 'sq.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · Why does a little distance help when you mic a bowed instrument?',
    options: ['The mic hears the whole body, not one part', 'It removes the room from the sound', 'It cuts the bow’s attack off completely'],
    correct: 'The mic hears the whole body, not one part',
    explain: 'A bowed instrument radiates from its whole body; a little distance lets the mic hear the whole instrument, with the room.',
    why: {
      'It removes the room from the sound': 'Distance adds room; it does not remove it.',
      'It cuts the bow’s attack off completely': 'The attack is still there, in proportion with the body.',
    },
  },
  {
    id: 'sq.ctx.1',
    page: 'context',
    prompt: 'A quartet plays with a loud band. What helps the strings most?',
    options: ['Move amps and drums away; use close mics', 'Turn the band down and keep the pair', 'Push the pair up until the strings cut through'],
    correct: 'Move amps and drums away; use close mics',
    explain: 'Move loud amplifiers, drums and loudspeaker coverage away from the strings where you can; individual directional close mics give a usable margin before feedback, even without any feedback EQ.',
    why: {
      'Turn the band down and keep the pair': 'Even with the band turned down, a distant pair still hears the band and the PA.',
      'Push the pair up until the strings cut through': 'More gain on a distant pair invites feedback.',
    },
  },
  {
    id: 'sq.ctx.2',
    page: 'context',
    prompt: 'A clip mic stays put on the violin as the player moves. What still changes?',
    options: ['Its angle to the monitors', 'Its distance to the violin', 'The violin’s own sound'],
    correct: 'Its angle to the monitors',
    explain: 'A clip holds the mic at the same distance from the instrument, but the mic’s angle to the monitors changes as the player moves. Recheck the wedges with the player in position.',
    why: {
      'Its distance to the violin': 'The clip keeps that distance fixed.',
      'The violin’s own sound': 'The instrument is the same; what changes is the mic’s angle to the monitors.',
    },
  },
  {
    id: 'sq.ctx.studio',
    page: 'context',
    prompt: 'STUDIO · A quartet recording in a quiet room. Where do you start?',
    options: ['A main pair alone, then listen', 'A close mic on each player first', 'Room mics first, the pair last'],
    correct: 'A main pair alone, then listen',
    explain: 'Build the sound with the pair before adding spots; compare positions at a similar level; keep the room’s decay if it serves the music.',
    why: {
      'A close mic on each player first': 'Close mics are for separate control in the mix or for a loud stage; they are not the first step here.',
      'Room mics first, the pair last': 'Set the pair first, then judge any room mics against it.',
    },
  },
  {
    id: 'sq.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · A cardioid spot on the cello: where does it reject most?',
    options: ['Straight behind it', 'At its two sides, 90° off', 'Directly in front'],
    correct: 'Straight behind it',
    explain: 'A cardioid rejects the most sound from directly behind it; a super- or hypercardioid hears a little from directly behind and rejects most at an angle to either side of the rear. Use the mic’s real polar diagram to place the monitor.',
    why: {
      'At its two sides, 90° off': 'At its sides a cardioid is about half as sensitive as in front; that is not where it rejects most.',
      'Directly in front': 'In front is where it is most sensitive.',
    },
  },
  supportFirst('sq', 'twoMic'),
  {
    id: 'sq.two.1',
    page: 'twoMic',
    prompt: 'The spot is 1 m closer to the cello than the pair is. About how much earlier does it hear the cello?',
    options: ['About 2.9 ms', 'About 29 ms', 'About 0.3 ms'],
    correct: 'About 2.9 ms',
    explain: 'Sound travels about 343 m per second, so 1 m takes about 2.9 ms. That holds for one player in one place; several players, reflections and movement change it.',
    why: {
      'About 29 ms': 'That would be about 10 m of path difference.',
      'About 0.3 ms': 'That would be about 10 cm of path difference.',
    },
  },
  {
    id: 'sq.two.2',
    page: 'twoMic',
    prompt: 'The spots make the quartet sound hollow. What do you try first?',
    options: ['Turn down or move the spots, then compare', 'Flip each spot’s polarity, then listen again', 'Delay each spot by its distance'],
    correct: 'Turn down or move the spots, then compare',
    explain: 'Overlap, level and different arrival times can make the sum sound hollow. Turn the spots down or move them first. Test a delay only in the full mix, and compare it with the version without the delay.',
    why: {
      'Flip each spot’s polarity, then listen again': 'Polarity flips every frequency the same way; it cannot undo a time gap, whose effect changes with frequency.',
      'Delay each spot by its distance': 'One delay suits one player at best; try level and placement first.',
    },
  },
  {
    id: 'sq.prac.gain',
    page: 'practice',
    prompt: 'Which passage sets a quartet’s input gain?',
    options: ['The strongest accents and loud passages', 'The softest harmonics in the whole piece', 'Tuning, before the players warm up'],
    correct: 'The strongest accents and loud passages',
    explain: 'Set gain on the strongest ensemble accents, with headroom; then check the softest passages for noise.',
    why: {
      'The softest harmonics in the whole piece': 'The first accent would then overload.',
      'Tuning, before the players warm up': 'Tuning says nothing about the music’s peaks.',
    },
  },
  {
    id: 'sq.prac.3',
    page: 'practice',
    prompt: 'When is a viola or cello spot worth adding?',
    options: ['When a line needs more than the pair gives', 'At each concert, as a matter of routine', 'When the cellist asks for more level'],
    correct: 'When a line needs more than the pair gives',
    explain: 'Add a spot only when a musical line needs support: start with it muted, then raise it until the line is clearer without pulling it out of the group.',
    why: {
      'At each concert, as a matter of routine': 'Add a spot only when there is a clear need for one.',
      'When the cellist asks for more level': 'That is a monitoring request; the recording balance is a separate question.',
    },
  },
  abHole('sq', 'practice'),
  supportNeed('sq', 'practice', 'a quiet line'),
  { ...supportFirst('sq', 'practice'), id: 'sq.first2', prompt: 'A bass support mic sits 5 m closer to the basses than the main pair does. What happens?' },
];

const symptoms: Symptom[] = [
  {
    id: 'sq.s.lead',
    observation: 'The first violin dominates',
    firstChecks: 'The array’s distance, angle and the seating. Move the main array or rebalance with the players.',
    options: ['Move the pair or rebalance with the players', 'Add loud spots on the other three players', 'Cut the violin’s range with EQ'],
    correct: 'Move the pair or rebalance with the players',
    explain: 'The pair’s position decides who is nearest; move it, or rebalance with the players, before any spot.',
    why: { 'Add loud spots on the other three players': 'Three loud spots add overlap; fix the pair first.', 'Cut the violin’s range with EQ': 'EQ cuts the others in that range too.' },
  },
  {
    id: 'sq.s.inner',
    observation: 'The viola or cello vanishes',
    firstChecks: 'The main coverage and the arrangement. Reposition first; add a low-level support if needed.',
    options: ['Move the pair, then add a quiet support', 'Raise the whole mix until it appears', 'Pan that player to the center'],
    correct: 'Move the pair, then add a quiet support',
    explain: 'Coverage first: move the pair so all four are in view; then, if a line still needs it, add a low-level support mic.',
    why: { 'Raise the whole mix until it appears': 'Raising everything keeps the others on top.', 'Pan that player to the center': 'Panning moves the player in the image; it does not bring back what the pair misses.' },
  },
  {
    id: 'sq.s.scratch',
    observation: 'Bow scratch dominates',
    firstChecks: 'A local close perspective. Move or angle the mic and compare at matched level.',
    options: ['Move or angle the mic; compare', 'Low-pass all of the strings hard', 'Ask the player for less bow pressure'],
    correct: 'Move or angle the mic; compare',
    explain: 'A mic too close to where the bow meets the string hears the scratch: move it or angle it away, then compare at matched level.',
    why: { 'Low-pass all of the strings hard': 'A low-pass dulls the whole instrument.', 'Ask the player for less bow pressure': 'How to play is the player’s choice; where the mic goes is yours.' },
  },
  {
    id: 'sq.s.boom',
    observation: 'The cello sounds boomy',
    firstChecks: 'F-hole emphasis, proximity, room modes. Broaden the pickup before applying a low cut.',
    options: ['Let the mic hear more of the cello first', 'Move the spot right into the f-hole', 'Boost the highs to balance it out'],
    correct: 'Let the mic hear more of the cello first',
    explain: 'A spot close to an f-hole and aimed at it adds proximity effect and a local resonance. Let the mic hear more of the cello first.',
    why: { 'Move the spot right into the f-hole': 'Closer to the f-hole adds more of the boom.', 'Boost the highs to balance it out': 'That adds harshness; the low build-up is still there.' },
  },
  {
    id: 'sq.s.centre',
    observation: 'The center becomes weak',
    firstChecks: 'A/B (spaced pair) spacing and panning. Reduce the spacing or audition another array.',
    options: ['Reduce the spacing or try another pair', 'Pan the pair even wider to compensate', 'Raise the cello spot to fill it'],
    correct: 'Reduce the spacing or try another pair',
    explain: 'A spaced pair that is too wide thins out the middle: narrow it, or compare a coincident or near-coincident pair.',
    why: { 'Pan the pair even wider to compensate': 'Wider panning makes the middle even weaker.', 'Raise the cello spot to fill it': 'A spot raises one player; it does not fill the middle of the image.' },
  },
  {
    id: 'sq.s.fb',
    observation: 'Feedback as the players move',
    firstChecks: 'Monitor geometry and stage level. Lower the sends and correct placement before further EQ.',
    options: ['Lower the sends; correct the placement', 'Turn the monitors up loud enough to cover it', 'Ask the players to stop moving'],
    correct: 'Lower the sends; correct the placement',
    explain: 'Lower the sends at once. Then, with the players in position, use each mic’s real polar diagram to place the wedges.',
    why: { 'Turn the monitors up loud enough to cover it': 'Louder monitors make feedback likelier.', 'Ask the players to stop moving': 'Players move; the setup must allow it.' },
  },
  {
    id: 'sq.s.bow',
    observation: 'A clip or cable hits the bow',
    firstChecks: 'The mount and the cable route. Stop, refit with the player, and repeat the movement checks.',
    options: ['Stop; refit with the player; recheck', 'Tape the cable to the instrument', 'Ask the player to bow more gently from now on'],
    correct: 'Stop; refit with the player; recheck',
    explain: 'Stop. Refit the mount and reroute the cable with the player, then repeat the full movement checks.',
    why: { 'Tape the cable to the instrument': 'Never tape to varnish; reroute and refit.', 'Ask the player to bow more gently from now on': 'The setup must leave the bow clear.' },
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'sq.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A quartet recording in a quiet hall. Phantom power on every input; the players are seated as they like.',
    setups: [
      { id: 'a', label: 'An X/Y pair about 1.5 m in front and 2.1 m up, aimed across all four', ok: true, power: 'phantom', feedback: 'The quartet and the room as one picture, with a dependable mono sum.' },
      { id: 'b', label: 'A 17 cm, 110° pair in front of the group, plus a cello spot at low level', ok: true, power: 'phantom', feedback: 'Fair: one main pair, and one support mic for a line that needs it.' },
      { id: 'c', label: 'Four clip mics on the instruments and no pair', ok: false, power: 'phantom', feedback: 'That gives you control on a loud stage, but not the blend a hall recording needs.' },
      { id: 'd', label: 'A spaced pair 2 m apart, right at the players’ chairs', ok: false, power: 'phantom', feedback: 'Too wide and too close: it leaves a hole in the middle, and the nearest player dominates.' },
      { id: 'e', label: 'Re-seat the quartet in a straight line for the pair', ok: false, power: 'phantom', feedback: 'Seat them as they prefer; the mics adapt.' },
    ],
    reasons: [PAIR_REASON, SAFE_REASON, POWER_REASON, BRAND_REASON, SPOTS_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a main pair first, the players’ seating kept, and support mics only for a line that needs them.',
  },
  {
    id: 'sq.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · The quartet plays with a loud band on a festival stage, with a PA and wedges.',
    setups: [
      { id: 'a', label: 'A close mic on each player, amps moved away, wedges where the mics hear least', ok: true, power: 'phantom', feedback: 'Close mics, loud sources moved away, and monitors placed where the mics hear least.' },
      { id: 'b', label: 'Instrument-mounted mics fitted with the players, cables run clear of the bows', ok: true, power: 'phantom', feedback: 'Fair: each mic stays at the same distance as its player moves. Recheck the monitors with the players in place.' },
      { id: 'c', label: 'A distant pair for the PA, turned up until the strings cut through', ok: false, power: 'phantom', feedback: 'A distant pair on a loud stage feeds back first.' },
      { id: 'd', label: 'Clip mics taped to the varnish', ok: false, power: 'phantom', feedback: 'Never adhesive on varnish; use a mount made for the instrument.' },
      { id: 'e', label: 'Ring the system out loudly before the show', ok: false, power: 'phantom', feedback: 'Not loudly: keep any ring-out short and controlled, and check gain at conservative levels.' },
    ],
    reasons: [{ id: 'r.close', label: 'Close directional pickup for the loud stage', role: 'required', feedback: 'Say why: against a loud band, the strings need close mics.' }, SAFE_REASON, POWER_REASON, BRAND_REASON, { id: 'r.pair', label: 'A distant pair gives the most natural PA sound', role: 'wrong', feedback: 'Natural for a recording, but a distant pair on a loud stage is the first to feed back.' }],
    explain: 'Two setups pass. What counts is the reasoning: close pickup, loud sources moved away, monitors placed where the mics reject the most sound, and the bows left clear.',
  },
];

const predictions: EnsembleLesson['predictions'] = {
  microphone: { prompt: 'Before you look: which pattern hears the most of the room around a quartet?', options: ['Omni', 'Cardioid', 'Figure-8'], after: 'Now sweep SOURCE ANGLE around the pattern and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the pair from 1 m to 2 m in front. What changes most?', options: ['More room and a more even balance', 'Only the level', 'The first violin dominates more'], after: 'Farther back, the distances to the four players even out: the NEAR / FAR readout shrinks, and the room comes up. Compare at matched level.' },
  context: { prompt: 'The monitor sits on the floor in front of the quartet. Can the cello spot reject the monitor?', options: ['Yes — turn the mic’s back toward it', 'No — only an omni can', 'It is already in the null'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'A main pair and a cello spot. If you flip mic B’s polarity, what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE to another player.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'sq.q.1',
    covers: 'meet',
    prompt: 'How would you describe a bowed instrument as a sound source?',
    options: ['A large, complex radiating body', 'A small point at the bridge', 'A sound that leaves from the scroll end'],
    correct: 'A large, complex radiating body',
    explain: 'The body gives off sound in a complex way, driven by the strings and the bow, so what a mic hears changes with its position.',
    why: { 'A small point at the bridge': 'The bridge drives the body; the body radiates.', 'A sound that leaves from the scroll end': 'The scroll is the tuning end; the body radiates.' },
  },
  {
    id: 'sq.q.2',
    covers: 'meet',
    prompt: 'In the quartet as drawn, who sits on the audience’s left?',
    options: ['The first violin', 'The cello player', 'The viola player'],
    correct: 'The first violin',
    explain: 'This lab draws the first violin on the left, then the second violin, with the viola and cello on the right — orders vary by group.',
    why: { 'The cello player': 'The cello is on the right in both quartet seatings drawn here.', 'The viola player': 'The viola sits right of center or on the right.' },
  },
  {
    id: 'sq.q.3',
    covers: 'meet',
    prompt: 'Why verify a good listening spot through the mics?',
    options: ['A mic cannot focus the way ears do', 'Mics simply hear less than ears', 'The players move about while you listen'],
    correct: 'A mic cannot focus the way ears do',
    explain: 'Your ears pick out what you pay attention to; a mic does not. Check the spot through the actual microphones.',
    why: { 'Mics simply hear less than ears': 'Mics do not simply hear less; they cannot focus on one sound the way ears do.', 'The players move about while you listen': 'The players stay in place; the difference is that a mic cannot focus on one sound.' },
  },
  {
    id: 'sq.q.4',
    covers: 'setups',
    prompt: 'Where might a quartet’s main pair start?',
    options: ['In front and above, 1–2 m out', 'Among the players, at chair height', 'Behind the quartet, near the wall'],
    correct: 'In front and above, 1–2 m out',
    explain: 'In front of and above the group, about 1–2 m out and 1.8–2.5 m up — a starting point to try, with a view across all four.',
    why: { 'Among the players, at chair height': 'The pair would get in their way and hear mostly the nearest player.', 'Behind the quartet, near the wall': 'Behind them it hears their backs and the wall.' },
  },
  {
    id: 'sq.q.5',
    covers: 'setups',
    prompt: 'For larger string sections, what do support mics cover?',
    options: ['Groups of three or four players', 'Each desk, with one mic per music stand', 'Only the first chair of each section'],
    correct: 'Groups of three or four players',
    explain: 'Support mics cover part of a section, from about 1–1.5 m away. In one example, each mic covers three or four players. You do not need one for every desk (music stand) by default.',
    why: { 'Each desk, with one mic per music stand': 'One per desk is not needed by default.', 'Only the first chair of each section': 'A soloist mic is for a featured line; supports cover sections.' },
  },
  riggingDiag('sq'),
];

export const E11_LESSON: EnsembleLesson = {
  id: 'E11',
  labId: 'ensembles',
  title: 'String Quartet and Sections',
  subtitle: 'A pair in front of the quartet, one support if needed — then the larger string sections',
  noun: { one: 'string quartet', many: 'string quartets' },
  model: E11_MODEL,
  micTypeIds: ['arrCard', 'arrOmni', 'arrFig8'],
  zones: E11_ZONES,
  setupPairs: [
    { label: 'The main pair and a cello spot', A: { zone: 'q.main', typeId: 'arrCard', pattern: 'cardioid' }, B: { zone: 'q.vc', typeId: 'arrCard', pattern: 'cardioid' }, variants: ['quartet'], line: 'The spot supports the cello line at a lower level than the pair; check the sum in mono.' },
    { label: 'The main pair and a cello spot', A: { zone: 'q.main', typeId: 'arrCard', pattern: 'cardioid' }, B: { zone: 'q.vc2', typeId: 'arrCard', pattern: 'cardioid' }, variants: ['quartetVa'], line: 'The spot supports the cello line at a lower level than the pair; check the sum in mono.' },
    { label: 'The main pair and a viola support', A: { zone: 's.main', typeId: 'arrOmni', pattern: 'omni' }, B: { zone: 's.va', typeId: 'arrCard', pattern: 'cardioid' }, variants: ['sections'], line: 'The support mic brings out the violas, at a lower level than the pair; check the sum in mono.' },
  ],
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    {
      id: 'sq.prac.order',
      page: 'practice',
      prompt: 'A quartet recording setup, in order:',
      steps: [
        { text: 'Sketch the seating, loudspeakers, walkways and stands', early: 'Start with the plan: where everyone sits and where things go.' },
        { text: 'Hear the players’ range; agree on clearances with them', early: 'Hear them and agree on clearances before any mic goes up.' },
        { text: 'Build an X/Y or 17 cm main pair', early: 'The main pair comes before any comparison or support.' },
        { text: 'Change height, then distance, one at a time', early: 'Adjust once the pair is up and you have a first picture.' },
        { text: 'Add one support only if a line needs it', early: 'A support comes last, for a line that needs it.' },
      ],
      explain: 'Plan, hear the players and agree on clearances, build the pair, change one thing at a time — and only then add a support mic, for a line that needs it.',
    },
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Two violins, a viola and a cello playing as one ensemble. This lesson also covers the bigger sections of a string orchestra: violins, violas, cellos and double basses.', src: 'LESSON-QUARTET' },
    { title: 'THE CENTRAL CHOICE', text: 'Capture the group blending in the room, or mic the players separately, for reinforcement (live sound through a PA) or for more control in the mix. Neither is best everywhere.', src: 'LESSON-QUARTET' },
    { title: 'HOW IT IS SEATED', text: 'As the players and musical director prefer, keeping eye contact. This lab draws an arc with the first violin on the left; the viola and cello swap places in some groups.', src: 'LESSON-QUARTET' },
    { title: 'ITS SIZE', text: 'The quartet’s arc is about 2.5 m across; the string sections, about 8 m. These are typical layouts, not particular groups.', src: 'LESSON-QUARTET' },
  ],
  sound: {
    stages: [
      { title: 'The whole body radiates', text: 'Each instrument gives off sound from its whole body, driven by its strings and the bow. That makes it a large, complex source.' },
      { title: 'Position changes the mix', text: 'Close in, a mic hears the bow and the nearest part of the body; farther away, it hears the whole instrument with the room.' },
      { title: 'The room blends them', text: 'Reflections blend the four instruments into one sound, and that is what a main pair hears.' },
    ],
    attack: 'The start of a bow stroke and pizzicato (plucked) notes reach a close mic first and most clearly; a main pair hears them in proportion with the body and the room.',
    body: 'This is the sustained sound of the instruments, blended in the room. A main pair hears the blend; a spot hears more of one player and the bow. These are tendencies: groups and rooms vary.',
    head: { diameterMm: 2600, rods: 0, label: 'a string quartet', strikeSrc: 'LESSON-QUARTET' },
  },
  setting: {
    items: [
      { id: 'bows', label: 'the bows’ sweep and the players’ movement', short: 'BOWS', note: 'Check the full bow sweep, the left hand’s travel, chair movement, the cello’s endpin and the cable slack before anything is final.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Check the full bow sweep, left-hand travel, chair movement, cello endpin and cable slack (L50)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'eyes', label: 'the players’ eye contact', short: 'SIGHTLINES', note: 'Seat the group as the players prefer; preserve eye contact and the conductor’s view. Put stands where they block nobody’s view.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Preserve eye contact and conductor visibility (L8)' }, tag: 'KEEP CLEAR', scene: 'all' },
      { id: 'varnish', label: 'the instruments’ varnish and bridges', short: 'INSTRUMENTS', note: 'No adhesive on varnish, nothing on the bridge that is not made for it, no cable pulling on the instrument; mounts made for it, with the player’s approval.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Do not use ordinary adhesive on varnish or let a cable pull on the instrument (L50)' }, tag: 'HANDS OFF', scene: 'all' },
      { id: 'band', label: 'loud amps, drums and loudspeakers', short: 'LOUD STAGE', note: 'On a band stage, move loud amplifiers, drums and loudspeaker coverage away from the strings where you can.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Move loud amplifiers, drums and loudspeaker coverage away from the strings where feasible (L48)' }, tag: 'SPILL', scene: 'stage' },
      { id: 'wedges', label: 'the wedges', short: 'MONITORS', note: 'Use the mic’s real polar diagram to place the wedges, with the player in position. Aiming a null at a loud source does not guarantee silence.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Place wedges using the actual microphone’s polar diagram (L49)' }, tag: 'FEEDBACK', scene: 'stage' },
      { id: 'room', label: 'the room’s decay', short: 'THE ROOM', note: 'Keep the room’s decay if it serves the music; move the group or the pair if reflections smear entrances.', prov: { kind: 'sourced', src: 'LESSON-QUARTET', quote: 'Preserve the room decay if it serves the music (L37)' }, tag: 'PART OF THE SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: first decide how much reinforcement the audience needs — a quiet hall may need little or none, and a band stage may need close directional mics. Keep a separate recording mix where the system allows; mono PA coverage may serve the audience better than hard-panned sections.',
    studio: 'A RECORDING: use a quiet room and low-noise mics. Build the sound with the pair, compare positions at a similar level, and add a spot only when a line needs it.',
  },
  diagnostic,
  practice: {
    task: 'Sketch the seating, hear the range of playing and agree on clearances, build a main pair and change one thing at a time, add one support mic only for a line that needs it, and adapt for a quiet hall or a loud stage without causing feedback. With the players’ agreement, log what you tried: use the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'seat', label: 'The seating and the room', kind: 'text' },
      { id: 'goal', label: 'What it is for', kind: 'choice', choices: ['recording', 'quiet hall', 'band stage'] },
      { id: 'pair', label: 'Main pair: method, height, distance', kind: 'text' },
      { id: 'support', label: 'Any support, and the line it served', kind: 'text' },
      { id: 'clear', label: 'Bow, cable and stand clearances checked', kind: 'text' },
      { id: 'notes', label: 'What you heard: inner voices, cello, room, mono (in words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The quartet order (1st violin, 2nd violin, viola, cello, or the viola and cello swapped) is a drawing default: no source read gives a standard order. The arc (1.3 m round a point 1 m in front) is a drawing default.', dims: [] },
    { text: 'The quartet pair is drawn 1.5 m in front and 2.1 m up (inside the lesson’s 1–2 m and 1.8–2.5 m trial). The cello spot is drawn 0.9 m out (inside the cello lesson’s 0.6–1.2 m); the close mics 30 cm out (inside the violin and cello lessons’ 25–35 cm).', dims: [] },
    { text: 'The string sections are the Full Orchestra lesson’s strings (10-8-6-6-4, drawing defaults); the supports 1.25 m from four players (inside 1–1.5 m).', dims: [] },
  ],
  live: { wedges: E11_WEDGES },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. A quartet has no single right setup: seat the players as they like, start with a pair in front of and above them, change height and distance one at a time, and add a support only for a line that needs it. Every group, room and stage is different: experiment, compare at matched level, and trust your ears. The lab is silent and draws a simplified picture: typical seatings, ideal patterns, straight paths and distances read from the drawing. Mounts only with the players’ approval, and no adhesive on the varnish; protect your hearing; avoid uncontrolled feedback.',
  copy: { words: ensembleWords('string quartet') },
  ensemble: {
    seatings: { quartet: 'quartet.arc', quartetVa: 'quartet.arcVa', sections: 'strings.american' },
    setups: E11_SETUPS,
    placeZones: E11_PLACE,
    worked: { quartet: 'xy', quartetVa: 'xy', sections: 'sab' },
    meet: {
      figureTitle: 'STRING QUARTET',
      figureBadge: 'From above, as the audience faces it · a typical layout, not a particular group',
      sectionsNote: 'The quartet is four players on an arc, facing each other and the hall: 1st violin, 2nd violin, viola, cello. Switch SEATING to swap the viola and cello, or to see the larger sections. Tap a player.',
      soundNote: 'The arcs show WHERE each instrument’s sound leaves it — never how loud. Each body radiates up and out with its strings and bow; the room blends the four into the sound a main pair hears.',
      mainAt: Q_C,
    },
    before: [
      { title: 'SEAT THEM AS THEY LIKE', text: 'Preserve the players’ eye contact and the conductor’s view; the mics adapt to the seating, not the other way around.' },
      { title: 'HEAR THE RANGE', text: 'Ask to hear soft sustained notes, a strong accent, pizzicato (plucked notes), low cello notes and passages for the inner voices (second violin and viola). Add tremolo, harmonics or mutes if the music uses them. Note the balance first.' },
      { title: 'DECIDE WHAT IT IS FOR', text: 'Capture the quartet blending in the room, or mic the players separately, for live sound or for more control in the mix. Neither is best everywhere.' },
      { title: 'CLEARANCES', text: 'The bow’s sweep, the left hand, the chair, the cello’s endpin and the cable slack — checked with the players, before anything is final.' },
    ],
    safety: 'Mounts only with the player’s approval: no adhesive on the varnish, nothing on the bridge unless it is made for the bridge, no cable pulling on the instrument, and every bow sweep left clear. Keep stands stable and clear of the players’ movement. Rigging anything over the players is a job for the venue only. Protect your hearing; avoid uncontrolled feedback.',
    workedWords: {
      begin: 'After our research, this is where we suggest you begin: a central pair in front of and above the players, with a view across all of them. It is a place to start, not the one best place.',
      clearance: 'Put the stand in front of the group, clear of the bows’ sweep, the cello endpins, the players’ sightlines and any conductor. Lay its cable flat and out of the way.',
    },
    learnZones: [
      'What you just did, in words. After our research, the blue zones are where we suggest you begin with the main pair’s center — for a quartet, 1–2 m in front and 1.8–2.5 m up; for larger sections, over or just behind the podium, 3–4 m up.',
      'Change height and distance separately, checking the cello’s definition, the first violin’s dominance, the inner voices and the room’s decay at each step.',
      'Keep the pair’s own geometry as you move it: changing the 17 cm pair’s spacing makes a different near-coincident pair.',
    ],
  },
};
