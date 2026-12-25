/**
 * C09a VIOLIN / FIDDLE — the lesson's pages as DATA (blueprint §7). The
 * words come from the owner's lesson (docs/labs/miking/source_text/Violin-
 * Fiddle-Miking-Technique.txt, cited "L<n>" in COMMENTS only) with the fixes
 * logged in docs/labs/miking/CORRECTIONS_LOG.md (V-01 … V-06) applied.
 *
 * OWNER RULING 2026-10-04 — learner-facing presentation: suggested starting
 * points, never dogma; no source, brand or model in learner text; no badges.
 * The 0.5–1.2 m stand distance is the lesson's own unsourced trial (L75): it
 * is offered as a modest suggestion, nothing more.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, clearReason, docReason, feedbackSymptom, gainCheck, hearingCheck, hearingDiag, hollowSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, superNull, type Words } from '../shared/bowed/bowedItems.ts';
import { STANDING, VIOLIN_MODEL } from './geometry.ts';
import { VIOLIN_ZONES } from './model.ts';
import { VIOLIN_COPY } from './copy.ts';

const W: Words = { noun: 'violin', player: 'violinist', moving: 'the bow’s sweep and the bow arm' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the violin',
    goal: 'Get to know the violin (the fiddle is the same instrument) — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The bow drives the strings; the bridge carries their vibration into the small hollow body. The player holds the violin under the chin, standing or seated, and the bow sweeps out to the player’s right.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a bowed string becomes sound — the bow’s grip and slip, the rocking bridge, the top and back — and where the sound leaves the violin.',
    credit: { scenarios: ['vn.snd.1', 'vn.snd.2', 'vn.snd.3'], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'The bow’s grip and slip keep the string going; the bridge rocks; the top and back radiate, in a pattern that changes with frequency. A mic very close hears one slice; a little distance blends the whole violin. These are tendencies, and violins vary.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the violin sits under the chin, where the bow and the bow arm sweep, and where the music stand and the neighbors are. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['vn.set.1', 'vn.set.2', 'vn.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The bow and the bow arm sweep out to the player’s right, and the player’s head is at the chin rest. No mic, stand or cable goes there. Ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the violin by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['vn.mic.1', 'vn.mic.2', 'vn.mic.3', 'vn.mic.4', 'vn.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Pattern, power, size and mount decide what a mic can do here. A stand mic in front gives the whole violin, blended; a miniature on the violin stays put as the player moves. Both condensers need phantom power.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — in front of the player and a little above the violin, aimed at the bridge, clear of the bow — then move the mic and see what changes.',
    credit: { scenarios: ['vn.place.1', 'vn.place.2', 'vn.place.3', 'vn.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'A suggested zone is a place to begin, not a rule. Each one is measured from the part it names, such as the bridge. The stand distances are only suggestions. Distance, height and angle are separate things to try, and the bow’s clearance comes first.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do, and why a fiddle on a loud stage and a solo violin in a studio need different choices.',
    credit: { scenarios: ['vn.ctx.1', 'vn.ctx.2', 'vn.ctx.studio', 'vn.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear, off to each side. Real nulls are shallower than the picture shows, the violin’s top reflects stage sound into the mic, and no mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a close and a farther mic on one violin can sound thin together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: ['vn.two.1', 'vn.two.2', 'vn.two.3', 'vn.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics at different distances hear the violin at different times: some frequencies cancel in the sum. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay. Judge the pair in mono, at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — distance, angle, the pattern, the player’s movement, the mount and how two mics combine — before reaching for tone controls.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one violin mic in the right order, choose and justify a setup for a studio solo and a live fiddle, and say what would justify a second mic.',
    credit: { scenarios: ['vn.prac.order', 'vn.prac.gain', 'vn.prac.setup1', 'vn.prac.setup2', 'vn.prac.3', 'vn.mix.1', 'vn.mix.2', 'vn.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real violin.' },
    takeaway: 'To pass, keep safe clearance from the bow, the bow arm and the player’s head, check power and level correctly, give a reason for the mic’s pattern, and explain polarity versus delay correctly. Choosing by brand or by the “loudest” position does not pass. More than one setup can pass.',
  },
};

/*
 * THE CHECKS. Lesson lines in comments only: vn.snd.* L6 (complex,
 * frequency-dependent radiation) and standard string physics · vn.set.* L6,
 * L7, L65 · vn.mic.* L29, L36, L37 · vn.place.* L9, L36, L45 · vn.ctx.* L35,
 * L38 · vn.two.* L33 · vn.prac.* / vn.mix.* L33, L65-L71.
 */
const scenarios: MikingScenario[] = [
  {
    id: 'vn.snd.1',
    page: 'sound',
    prompt: 'How does a bow keep a violin note sounding?',
    options: ['It strikes the string again and again, faster than the eye can follow', 'It grips and drags the string, then lets it slip back — every cycle', 'It presses the string down onto the fingerboard to start the note'],
    correct: 'It grips and drags the string, then lets it slip back — every cycle',
    explain: 'Rosin on the hair grips the string and drags it with the bow; when the string’s pull wins, it slips back and is caught again. Grip and slip repeat once every vibration, for as long as the bow moves.',
    why: {
      'It strikes the string again and again, faster than the eye can follow': 'A bow never strikes: it grips and lets go. Striking a string, as a piano hammer does, is a different action.',
      'It presses the string down onto the fingerboard to start the note': 'The left hand’s fingers press the strings to choose the note; the bow sets them vibrating.',
    },
  },
  {
    id: 'vn.snd.2',
    page: 'sound',
    prompt: 'Why can a mic very close to one f-hole give a lopsided picture of the violin?',
    options: ['The f-hole is the one part of the violin that radiates sound at all', 'The f-hole blocks the high frequencies coming out of the body', 'The violin radiates differently from each part, and at each pitch'],
    correct: 'The violin radiates differently from each part, and at each pitch',
    explain: 'The top, the back and the f-holes each radiate their own mix, and the pattern changes with frequency. Very close to one spot, the mic hears that spot; a little distance blends them.',
    why: {
      'The f-hole is the one part of the violin that radiates sound at all': 'The top and back radiate most of the sound; the f-holes add the sound of air moving in and out of the body.',
      'The f-hole blocks the high frequencies coming out of the body': 'An opening blocks nothing; the issue is that one spot is not the whole violin.',
    },
  },
  {
    id: 'vn.snd.3',
    page: 'sound',
    prompt: 'One of the string’s shapes has a still point right under the bow. What happens to that shape?',
    options: ['It becomes the loudest shape, because the bow presses right there', 'The bow cannot drive it there, so it is weak in the sound', 'Nothing changes: the bow drives all of the shapes the same'],
    correct: 'The bow cannot drive it there, so it is weak in the sound',
    explain: 'The bow can drive a shape only as much as the string moves under the bow in that shape. At a still point it cannot drive the shape at all, so moving the bow toward or away from the bridge changes which overtones are strong.',
    why: {
      'It becomes the loudest shape, because the bow presses right there': 'The string does not move at a still point, so the bow cannot push that shape.',
      'Nothing changes: the bow drives all of the shapes the same': 'The bow can drive a shape only where the string moves in that shape. At a still point, it cannot drive the shape at all.',
    },
  },
  hearingCheck('vn.set.1', W),
  {
    id: 'vn.set.2',
    page: 'setting',
    prompt: 'On which side of the player does the bow sweep, out to arm’s length?',
    options: ['The player’s left, out past the scroll and the left hand', 'Straight up above the player’s head, clear of the music stand', 'The player’s right, reaching toward the audience at full stretch'],
    correct: 'The player’s right, reaching toward the audience at full stretch',
    explain: 'The bow arm is on the right. When a stroke reaches the tip of the bow, the hand is out at arm’s length, forward and to the right. When the frog (the end the hand holds) is at the strings, the tip of the bow reaches over the left shoulder. A stand mic comes in from the front, clear of both.',
    why: {
      'The player’s left, out past the scroll and the left hand': 'The left hand holds the neck; the bow arm and its sweep are on the right.',
      'Straight up above the player’s head, clear of the music stand': 'The bow crosses the strings at the violin, at shoulder height, sweeping across — not up.',
    },
  },
  {
    id: 'vn.set.3',
    page: 'setting',
    prompt: 'Before placing any mic, what do you ask the violinist?',
    options: ['Whether it is a violin or a fiddle, since each has its own mic position', 'Their posture, the bow’s reach, the passages and the sound wanted', 'Nothing: a starting point already says where the mic goes'],
    correct: 'Their posture, the bow’s reach, the passages and the sound wanted',
    explain: 'Check the real playing posture, the full up- and down-bow, the highest and lowest notes and the loudest and softest phrases — and the sound wanted: a classical solo and a fiddle in a band ask for different things.',
    why: {
      'Whether it is a violin or a fiddle, since each has its own mic position': 'Violin and fiddle are the same instrument; the music and the setting decide the mic, not the name.',
      'Nothing: a starting point already says where the mic goes': 'A starting point says where to begin, but the mic must also be out of reach of the bow and the player. So ask first.',
    },
  },
  {
    id: 'vn.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic very close to where the bow meets the strings tends to hear more of…',
    options: ['The air breathing in and out of the f-holes in the low notes', 'The bow — articulation, rosin noise and scratch', 'The whole violin and the room, blended together'],
    correct: 'The bow — articulation, rosin noise and scratch',
    explain: 'The bite starts where the hair grips the string, so a mic close to it hears more of it — and can overstate the friction. This is a tendency, so check it by ear.',
    why: {
      'The air breathing in and out of the f-holes in the low notes': 'That sound comes from the f-holes, a different place from the bow.',
      'The whole violin and the room, blended together': 'That is what a mic farther away tends to hear. Up close, one region dominates.',
    },
  },
  {
    id: 'vn.mic.1',
    page: 'microphone',
    prompt: 'Why might a miniature clipped to the violin suit a fiddler who moves?',
    options: ['Its clip stops it from hearing the monitors and the rest of the stage', 'It moves with the violin, so the distance holds as the player turns', 'It needs no power, so a spare input without phantom will do'],
    correct: 'It moves with the violin, so the distance holds as the player turns',
    explain: 'A mic on the violin keeps the same distance however the player turns. With a stand mic, the player can move out of its working zone. The miniature still hears the stage, and up close its sound is more colored.',
    why: {
      'Its clip stops it from hearing the monitors and the rest of the stage': 'A clip is a mount, not a pattern: the mic still hears the stage.',
      'It needs no power, so a spare input without phantom will do': 'This miniature condenser needs phantom power, through its adapter.',
    },
  },
  {
    id: 'vn.mic.2',
    page: 'microphone',
    prompt: 'A miniature aimed at an f-hole instead of the bridge tends to give…',
    options: ['Less level, and a much brighter, thinner sound', 'Exactly the same sound, only quieter overall', 'More level, and often a slightly duller color'],
    correct: 'More level, and often a slightly duller color',
    explain: 'Aimed at the f-hole, the mic tends to pick up more level, and the tone color is often a little duller than when the mic is aimed at the bridge. This tendency was seen in one setup, so check it by ear on the real violin.',
    why: {
      'Less level, and a much brighter, thinner sound': 'The f-hole tends to give more level, not less — and a duller rather than brighter color.',
      'Exactly the same sound, only quieter overall': 'A close mic’s aim changes both the level and the color.',
    },
  },
  {
    id: 'vn.mic.3',
    page: 'microphone',
    prompt: 'In a good, quiet room, why might you try an omni on a solo violin?',
    options: ['Because an omni rejects the room better than a cardioid', 'Because an omni works only at distances under 10 cm', 'For a broad, even pickup of the violin and the room'],
    correct: 'For a broad, even pickup of the violin and the room',
    explain: 'An omni hears all around, with no proximity effect (the low-end boost a directional mic gets up close). That is welcome when the room adds to the sound. A directional mic helps when the room is poor or other players are close.',
    why: {
      'Because an omni rejects the room better than a cardioid': 'An omni rejects nothing: it hears more of the room, not less.',
      'Because an omni works only at distances under 10 cm': 'An omni works at any distance; its job here is the broad, even picture.',
    },
  },
  {
    id: 'vn.mic.4',
    page: 'microphone',
    prompt: 'Your only spare input has no phantom power. Which of this module’s mics can you use?',
    options: ['The miniature, because its clip carries the power', 'Neither: both condensers need phantom power to work', 'The stand condenser, as long as its cable is short'],
    correct: 'Neither: both condensers need phantom power to work',
    explain: 'Both of these mics are condensers: the stand mic needs phantom power, and the miniature needs it through its adapter. Find a powered input — or a different kind of mic.',
    why: {
      'The miniature, because its clip carries the power': 'A clip is a mount. The miniature still needs phantom power through its adapter.',
      'The stand condenser, as long as its cable is short': 'Cable length does not power a condenser.',
    },
  },
  {
    id: 'vn.place.1',
    page: 'placement',
    prompt: 'A starting point says “about 30 cm in front of where the bow meets the strings”. What is it measured from?',
    options: ['The player’s chin, where it sits on the violin’s chin rest', 'The strings where the bow meets them — not the scroll or the body', 'The floor under the player, since that is easy to measure'],
    correct: 'The strings where the bow meets them — not the scroll or the body',
    explain: 'A distance means something only with the part it is measured from. The same 30 cm from the chin rest or the scroll puts the mic somewhere else — which is why every readout names its reference.',
    why: {
      'The player’s chin, where it sits on the violin’s chin rest': 'That is a different reference, well behind the bow.',
      'The floor under the player, since that is easy to measure': 'The floor says nothing about the mic’s distance from the violin.',
    },
  },
  {
    id: 'vn.place.2',
    page: 'placement',
    prompt: 'You bring the mic from about a meter to about 30 cm from the violin. What tends to change?',
    options: ['Only the level rises; the tone stays exactly the same', 'More bow articulation and detail; less of the room', 'Less low end, because the mic is now nearer the strings'],
    correct: 'More bow articulation and detail; less of the room',
    explain: 'Moving closer tends to bring more of the bow and the strings, more separation, and less room. Too close, the scratch can take over — and a directional mic adds low end (proximity effect).',
    why: {
      'Only the level rises; the tone stays exactly the same': 'Distance changes the balance too: more bow, less room, and more proximity effect on a directional mic.',
      'Less low end, because the mic is now nearer the strings': 'A directional mic moved closer tends to gain low end, not lose it.',
    },
  },
  {
    id: 'vn.place.3',
    page: 'placement',
    prompt: 'Where should a body-clip miniature’s capsule point on a violin?',
    options: ['At the player’s chin, to catch the breath with the note', 'At the scroll, which is farthest from the bow', 'At the bridge or an f-hole, away from the player’s face'],
    correct: 'At the bridge or an f-hole, away from the player’s face',
    explain: 'Clipped to the bass-side rib (the violin’s side), the capsule points across the top at the bridge (brighter) or an f-hole (more level, duller), and away from the head to keep breath noise down.',
    why: {
      'At the player’s chin, to catch the breath with the note': 'Breath noise is what to avoid: point the capsule away from the head.',
      'At the scroll, which is farthest from the bow': 'The scroll radiates little. The bridge and the f-holes are the useful targets.',
    },
  },
  {
    id: 'vn.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What must a violin mic, its stand and its cable stay clear of?',
    options: ['The front of the violin, so the audience can see it', 'The bow’s sweep, the bow arm and the player’s head', 'The music stand, so the player can see the part and the conductor'],
    correct: 'The bow’s sweep, the bow arm and the player’s head',
    explain: 'Clearance comes first: both ends of the bow, the bow arm at full stretch, and the head at the chin rest. Stop the player before you move anything, then check a full bow stroke again.',
    why: {
      'The front of the violin, so the audience can see it': 'In front is where a stand mic usually goes. The gear must stay clear of whatever moves.',
      'The music stand, so the player can see the part and the conductor': 'Sight lines matter, but safety is about what moves: the bow, the arm and the head.',
    },
  },
  {
    id: 'vn.ctx.1',
    page: 'context',
    prompt: 'A fiddler plays a solo beside a banjo and drums on a loud stage. A good first step for the mic?',
    options: ['A farther mic, so the band blends naturally into the violin', 'Turn the violin channel up until it rises above the rest of the band', 'A closer mic or an approved miniature, aimed to reject stage sound'],
    correct: 'A closer mic or an approved miniature, aimed to reject stage sound',
    explain: 'On a loud stage, closer pickup and a pattern aimed to reject stage sound give more violin relative to the band and the monitors. A farther mic suits a quiet room; more gain raises the band in that channel too.',
    why: {
      'A farther mic, so the band blends naturally into the violin': 'Farther brings in more band and monitors — the opposite of what a loud stage needs.',
      'Turn the violin channel up until it rises above the rest of the band': 'More gain raises everything that mic hears, and brings feedback closer.',
    },
  },
  superNull('vn.ctx.2', 'context', 'wedge'),
  {
    id: 'vn.ctx.studio',
    page: 'context',
    prompt: 'A solo classical violin in a good studio room. What is a fair first choice?',
    options: ['Two close miniatures, one on each side, to make it stereo', 'A mic as close to the bridge as it will go, for the detail', 'One stand mic in front and above, then small changes by ear'],
    correct: 'One stand mic in front and above, then small changes by ear',
    explain: 'A modest distance blends the violin and the room into a balanced sound; adjust height, angle and distance by ear. Two close mics are optional, and a very close mic can sound scratchy.',
    why: {
      'Two close miniatures, one on each side, to make it stereo': 'A small solo instrument does not need stereo, and with two close mics it can seem to shift left and right as the player turns.',
      'A mic as close to the bridge as it will go, for the detail': 'A very close mic overstates friction and rosin. Start farther back, where the sound is blended.',
    },
  },
  {
    id: 'vn.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · How does a bow keep the violin sounding?',
    options: ['By striking the string many times a second, faster than we can see', 'By gripping the string and letting it slip back, every cycle', 'By blowing air across the f-holes as it moves'],
    correct: 'By gripping the string and letting it slip back, every cycle',
    explain: 'Grip and slip, once every vibration — so the sound carries the bow’s own texture as well as the note. A close mic hears more of that texture.',
    why: {
      'By striking the string many times a second, faster than we can see': 'A bow never strikes; it grips and releases.',
      'By blowing air across the f-holes as it moves': 'The bow touches only the strings; air moves in and out of the f-holes because the body vibrates.',
    },
  },
  {
    id: 'vn.two.1',
    page: 'twoMic',
    prompt: 'Why can a close spot mic and a farther mic on one violin sound thin together?',
    options: ['The farther mic inverts the sound on its way there, so it cancels', 'Two mics on one source cancel each other’s low end in the sum', 'The sound reaches them at different times, so some frequencies cancel'],
    correct: 'The sound reaches them at different times, so some frequencies cancel',
    explain: 'The farther mic hears each note a little later. When the two mics are summed, some frequencies arrive out of step and cancel, leaving a row of notches like the teeth of a comb. Move or rebalance a mic first, then check polarity at matched levels.',
    why: {
      'The farther mic inverts the sound on its way there, so it cancels': 'Distance delays a sound; it does not flip its polarity.',
      'Two mics on one source cancel each other’s low end in the sum': 'Cancellation depends on the delay and the levels: some frequencies dip, others add.',
    },
  },
  polarityDelay('vn.two.2'),
  matchedLevels('vn.two.3'),
  {
    id: 'vn.two.4',
    page: 'twoMic',
    prompt: 'In a chamber-music recording with a main pair already in place, how do you use a violin spot mic?',
    options: ['Make it the loudest channel, since the violin plays the melody', 'Raise it only when the balance needs it, and check it in mono', 'Mute the main pair whenever the violin has the tune'],
    correct: 'Raise it only when the balance needs it, and check it in mono',
    explain: 'The main pair carries the sound of the whole ensemble; a spot supports it. Bring it up gradually, make sure the violin does not suddenly sound closer than the group, and check the blend in stereo and mono.',
    why: {
      'Make it the loudest channel, since the violin plays the melody': 'A loud spot pulls the violinist unnaturally forward.',
      'Mute the main pair whenever the violin has the tune': 'The main pair is the picture of the group; the spot only supports it.',
    },
  },
  gainCheck('vn.prac.gain', W),
  {
    id: 'vn.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second violin channel?',
    options: ['Two channels give the mix engineer more options to choose from later on', 'The violin needs more level in the mix than one mic can give it', 'The first mic works alone; the pair adds something and holds up in mono'],
    correct: 'The first mic works alone; the pair adds something and holds up in mono',
    explain: 'A second mic adds a different perspective, but also a delay. If the pair loses body, move or rebalance a mic and check polarity, or leave the second mic out.',
    why: {
      'Two channels give the mix engineer more options to choose from later on': 'More channels add spill, another cable and the need to check how the mics combine. A second mic should make the sound better.',
      'The violin needs more level in the mix than one mic can give it': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'vn.mix.1',
    page: 'practice',
    prompt: 'A starting point reads “5–10 cm from the side of the violin”. What is it measured from?',
    options: ['The bridge, which all violin distances are measured from', 'The player’s shoulder, where the violin rests', 'The violin’s side (the rib), near its wide lower end'],
    correct: 'The violin’s side (the rib), near its wide lower end',
    explain: 'Always measure from the part the starting point names. Some starting points name the bridge, some where the bow meets the strings, and this one the side — different numbers for the same spot.',
    why: {
      'The bridge, which all violin distances are measured from': 'Starting points name different parts; this one names the side.',
      'The player’s shoulder, where the violin rests': 'The shoulder is not part of the violin. Measure from the side it names.',
    },
  },
  nullOnPaper('vn.mix.2', 'wedge'),
  removeDelay('vn.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'vn.sym.scratch',
    observation: 'Scratch or rosin noise dominates',
    firstChecks: 'Is the mic too close to the bridge and the bow? Move it outward, up or back, and reassess the full phrase.',
    options: ['Cut the high frequencies on the violin channel first', 'Move the mic outward, up or back, then play the full phrase', 'Ask the player to bow more lightly for the whole of the session'],
    correct: 'Move the mic outward, up or back, then play the full phrase',
    explain: 'Very close to the bow, the mic overstates the friction. A little more distance or a different angle blends the note and the bow.',
    why: {
      'Cut the high frequencies on the violin channel first': 'EQ dulls the violin along with the scratch. Move the mic first.',
      'Ask the player to bow more lightly for the whole of the session': 'The bowing is the player’s art. The mic’s position is yours to change.',
    },
  },
  {
    id: 'vn.sym.dull',
    observation: 'The tone is dull or lacks detail',
    firstChecks: 'Is the mic too far, off axis or turned toward an f-hole? Adjust the angle and the position, and check the stage spill.',
    options: ['Boost the treble on the channel until the detail comes back', 'Too far, off axis, or turned to an f-hole: adjust angle and position', 'Swap to an omni mic, the brighter-sounding pattern on a violin up close'],
    correct: 'Too far, off axis, or turned to an f-hole: adjust angle and position',
    explain: 'Distance, an off-axis angle or an f-hole aim can each dull the sound. Change the mic’s position or angle first, then check what the stage adds.',
    why: {
      'Boost the treble on the channel until the detail comes back': 'EQ raises the hiss and spill along with the detail. Fix the angle first.',
      'Swap to an omni mic, the brighter-sounding pattern on a violin up close': 'A pattern swap is not the first fix: here the distance and aim caused it.',
    },
  },
  {
    id: 'vn.sym.string',
    observation: 'One string is much brighter than the others',
    firstChecks: 'Does the capsule hear only one region? Take a broader view and test all four strings.',
    options: ['Cut that string’s frequencies with a narrow EQ', 'Ask the player to avoid that string where possible', 'Move or re-aim the mic, then test all four strings'],
    correct: 'Move or re-aim the mic, then test all four strings',
    explain: 'A close capsule can favor the string or region it faces. A little more distance or a different angle evens the strings out.',
    why: {
      'Cut that string’s frequencies with a narrow EQ': 'The music moves between strings, and a fixed EQ cannot follow it. Move the mic instead.',
      'Ask the player to avoid that string where possible': 'The music decides the strings. The mic should serve all four.',
    },
  },
  {
    id: 'vn.sym.turn',
    observation: 'The tone changes as the player turns',
    firstChecks: 'Does the stand mic lose the view of the top? Define a working zone with the player, or test an approved miniature.',
    options: ['Compress the channel hard until the level stops changing', 'Ask the player to stand completely still', 'Agree on a working zone, or try an approved miniature'],
    correct: 'Agree on a working zone, or try an approved miniature',
    explain: 'A stand mic hears the violin from one place. Mark the spot with the player, or use a miniature that moves with the violin.',
    why: {
      'Compress the channel hard until the level stops changing': 'Compression evens the level but not the changing tone.',
      'Ask the player to stand completely still': 'Movement is part of playing; the setup should allow for it.',
    },
  },
  feedbackSymptom('vn.sym.feedback', W),
  hollowSymptom('vn.sym.hollow'),
];

const orderTasks: OrderTask[] = [
  {
    id: 'vn.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic violin setup in the order you would do them.',
    steps: [
      { text: 'Ask the player: posture, the bow’s full reach, the passages and the sound wanted', early: 'Start with the player and the music.' },
      { text: 'Hear the violin unamplified in the room, low string to high', early: 'Listen before choosing a mic.' },
      { text: 'Choose the mic and a stand or an approved clip', early: 'Choose once you know the player and the sound.' },
      { text: 'With the player stopped, place the mic in front and a little above, clear of the bow', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set input gain on the quietest AND loudest passages, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare distance, height and angle one change at a time, at matched levels', early: 'Compare only once the level is set safely.' },
      { text: 'Secure the stand and cable; recheck a full bow and the player’s movement', early: 'Secure it last, then watch the player’s whole motion again.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain with headroom for the loudest passage.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'vn.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Studio, a solo classical violin, a good quiet room. One channel, phantom power available.',
    setups: [
      { id: 'a', label: 'Small condenser about 0.5–1 m in front and a little above, aimed at the bridge', ok: true, power: 'phantom', feedback: 'A suggested starting point that blends the violin and the room. Then make small changes by ear.' },
      { id: 'b', label: 'Small condenser about 30 cm in front of where the bow meets the strings', ok: true, power: 'phantom', feedback: 'A suggested starting point for more definition — check by ear that the bow does not take over.' },
      { id: 'c', label: 'A mic a few centimeters from the bridge, for the most detail', ok: false, power: 'phantom', feedback: 'Very close to the bridge the friction and rosin take over — and the mic sits in the bow’s way.' },
      { id: 'd', label: 'Two miniatures, one on each side, to make the solo stereo', ok: false, power: 'phantom', feedback: 'A small solo instrument does not need stereo, and with two close mics it can seem to shift left and right as the player turns.' },
      { id: 'e', label: 'A stand mic level with the bow arm, beside the player’s right hand', ok: false, power: 'phantom', feedback: 'That is the bow arm’s path: the mic would be struck.' },
    ],
    reasons: [docReason('the bridge or where the bow meets the strings'), clearReason('the bow’s sweep, the bow arm and the player’s head'), POWER_REASON, { id: 'r.room', label: 'A modest distance lets the mic pick up some of the good room', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON('violin'), LOUD_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a sensible starting point measured from the part it names, clearance from the bow and the arm, and the power the mic needs.',
  },
  {
    id: 'vn.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage: a fiddler in a band with drums and a banjo, moving and stepping up for solos. Phantom power available.',
    setups: [
      { id: 'a', label: 'A miniature clipped to the bass-side rib, aimed at the bridge, away from the face', ok: true, power: 'phantom', feedback: 'A suggested starting point that moves with the fiddle — check the clip fits and the cable cannot tug on it.' },
      { id: 'b', label: 'A miniature on a holder behind the bridge, under the strings, checked for harshness', ok: true, power: 'phantom', feedback: 'A suggested starting point: steady as the player moves — compare the sound under and over the strings.' },
      { id: 'c', label: 'Small condenser 1 m in front, for a natural blended sound', ok: false, power: 'phantom', feedback: 'On a loud stage a mic a meter away hears the band and the monitors more than the fiddle.' },
      { id: 'd', label: 'A clip pushed onto the bridge, where the sound starts', ok: false, power: 'phantom', feedback: 'No mic goes on the bridge: a clip there can damp the bridge and put the instrument at risk.' },
      { id: 'e', label: 'A miniature taped to the top, by the f-hole', ok: false, power: 'phantom', feedback: 'Do not tape or stick a mic to the varnish or the f-hole edge. Use a mount made for the violin, with the player’s OK.' },
    ],
    reasons: [docReason('the bridge’s foot or the strings behind the bridge'), clearReason('the bow, the bow arm, the chin rest and the player’s face'), POWER_REASON, { id: 'r.move', label: 'A mic that moves with the fiddle keeps the sound steady as the player moves', role: 'optional', feedback: 'A fair reason to use a miniature in a live show.' }, BRAND_REASON('violin'), { id: 'r.loudest', label: 'Turn it up until the fiddle is louder than the banjo', role: 'wrong', feedback: 'More gain also turns up the stage sound in that mic, and brings feedback closer.' }],
    explain: 'Two setups pass, each with one miniature. What counts is the reasoning: a mount made for the violin, clearance from the bow and the face, the power the mic needs — and the movement the mount allows.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: how does a bow keep a note going?', options: ['It strikes the string very fast', 'It grips the string, then lets it slip', 'It presses the string against the fingerboard'], after: 'Now go EVENT by EVENT (or PLAY ONCE) and watch the string, the bridge and the top.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you bring the mic from a meter to about 30 cm. What changes?', options: ['More bow and detail', 'More of the room', 'It depends on this violin'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge is on the floor in front of the player. Where does a supercardioid aimed at the violin reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'What is the difference between a violin and a fiddle?',
    options: ['A fiddle has five strings and no f-holes', 'A fiddle is held on the right shoulder, not the left', 'None in the instrument — only the music it plays'],
    correct: 'None in the instrument — only the music it plays',
    explain: 'Violin and fiddle are two names for the same instrument, used in different kinds of music, though some fiddlers set theirs up a little differently. Choose the mic for the music and the setting.',
    why: {
      'A fiddle has five strings and no f-holes': 'A fiddle is a violin. It normally has four strings, and it has two f-holes.',
      'A fiddle is held on the right shoulder, not the left': 'Most fiddlers hold it like violinists, under the chin on the left.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'Which part carries the strings’ vibration into the violin’s body?',
    options: ['The bridge, standing on the top', 'The chin rest, at the tail end', 'The scroll, at the end of the neck'],
    correct: 'The bridge, standing on the top',
    explain: 'The strings cross the bridge, and the bridge stands on the top: it passes their vibration into the body.',
    why: {
      'The chin rest, at the tail end': 'The chin rest is for the player’s jaw.',
      'The scroll, at the end of the neck': 'The scroll is at the end of the pegbox; it carries little sound.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'How does a bow keep a note sounding?',
    options: ['It grips the string, then lets it slip back, every cycle', 'It strikes the string again and again, very fast, like a hammer', 'It holds the string still against the fingerboard'],
    correct: 'It grips the string, then lets it slip back, every cycle',
    explain: 'Grip and slip, once every vibration: the bow feeds the string as long as it moves.',
    why: {
      'It strikes the string again and again, very fast, like a hammer': 'A bow never strikes. It grips and lets go.',
      'It holds the string still against the fingerboard': 'The left hand presses the string down to choose the note; the bow sets it vibrating.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'A mic very close to one spot on the violin tends to…',
    options: ['Overstate that spot — friction, rosin or body', 'Hear the whole violin, evenly balanced across it', 'Lose the high notes of the violin altogether'],
    correct: 'Overstate that spot — friction, rosin or body',
    explain: 'The violin radiates differently from each part; very close, one region dominates. A little distance blends them.',
    why: {
      'Hear the whole violin, evenly balanced across it': 'That is what a little distance tends to give.',
      'Lose the high notes of the violin altogether': 'A close mic hears the highs fine; the issue is one region dominating.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'What must a stand mic and its cable stay clear of around a violinist?',
    options: ['The bow’s sweep, the bow arm and the player’s head', 'The music stand, so the player can read the music', 'The audience’s view of the violin and the player'],
    correct: 'The bow’s sweep, the bow arm and the player’s head',
    explain: 'Clearance comes first. Keep the mic, stand and cable clear of whatever moves: the bow at both ends and the bow arm at full stretch. Keep them clear of the player’s head at the chin rest too.',
    why: {
      'The music stand, so the player can read the music': 'Sight lines matter, but safety is about what moves.',
      'The audience’s view of the violin and the player': 'The view matters less than the player’s movement.',
    },
  },
  hearingDiag('q.6', W),
];

const floorY = STANDING.floorY;
const wedges: Wedge[] = [
  {
    id: 'wedge',
    label: 'the player’s floor wedge, in front, facing back at them',
    short: 'WEDGE',
    p: { x: 1500, y: floorY, z: 150 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'This wedge sits on the floor in front, facing back at the player. It is below the mic that is aimed at the violin, only a little past 90° off the mic’s axis. Tilt the mic’s front up to bring the wedge closer to where the pattern rejects most.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
  {
    id: 'side',
    label: 'another player’s wedge, off to the violinist’s left',
    short: 'SIDE WEDGE',
    p: { x: 900, y: floorY, z: -1100 },
    lift: 150,
    faces: { x: -0.6, y: 0, z: 0.8 },
    note: 'Off to one side, facing another player: well off the mic’s axis.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
];

export const C09A_LESSON: Lesson = {
  id: 'C09a',
  labId: 'strings',
  title: 'Violin and Fiddle',
  subtitle: 'In front and a little above, closer to the bow, or a clip on the violin',
  noun: { one: 'violin', many: 'violins' },
  model: VIOLIN_MODEL,
  micTypeIds: ['sdcCard', 'strMini'],
  zones: VIOLIN_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The violin is the smallest of the bowed string family, held under the chin on the left shoulder. Its four strings — G, D, A, E — run from the tailpiece over a thin bridge to the pegs below the scroll; the bow sets them vibrating, and the bridge passes the vibration into the hollow body. A fiddle is the same instrument, named for the music it plays.', src: 'DPA-VLN' },
    { title: 'WHERE YOU MEET IT', text: 'Orchestras, quartets and solo recitals; folk, bluegrass and country bands as the fiddle; studio sessions of every kind. This lesson covers one bowed violin: a studio solo, a live fiddle, and a spot mic in a group.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'It carries melodies and fast, articulate lines — and the player moves with them. Ask what the music needs: a classical soloist may want the room and a balanced sound; a fiddle beside a banjo and drums may need a closer, separated sound.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'A full-size violin’s body is about 36 cm long, about 59 cm with the neck and scroll. Its lowest note, the open G, is about 196 Hz. This lab draws a violin about that size, held under the chin by a player who is standing or seated.', src: 'MET-PIQUE' },
  ],
  sound: {
    stages: [
      { title: 'The bow grips the string', text: 'Rosin on the bow hair grips the string and drags it sideways with the bow. The real move is tiny; it is drawn many times larger here.' },
      { title: 'The string slips back', text: 'When the string’s pull gets stronger than the grip, it slips back past its resting place, and the hair catches it again. Grip and slip repeat once every vibration: that is how a bow keeps a note going.' },
      { title: 'The string rocks the bridge', text: 'The vibrating strings pull the top of the bridge from side to side, and the bridge rocks on its two feet.' },
      { title: 'The bridge drives the top', text: 'Under one foot the top moves in and out; under the other, a small wooden post inside — the soundpost — holds the top nearly still and passes the motion to the back. The top, the back and the air inside all vibrate.' },
      { title: 'Sound leaves the body', text: 'Sound leaves from the whole top and back and the f-holes, in a pattern that changes with frequency — so a mic very close to one spot hears that spot’s own mix, and a little distance blends the violin.' },
    ],
    attack: 'The start of a note: the bow catches the string with a little noise from the rosin and hair, called the bite. The bite is strongest where the bow meets the strings. A mic close to the bow tends to hear more of it, and can overstate the friction.',
    body: 'The sustained tone: the strings, the bridge, the top and back and the air inside ringing together, leaving from the whole body in a pattern that changes with frequency. A little distance tends to blend it with the room. These are tendencies, and violins vary.',
    head: { diameterMm: 0, rods: 0, label: 'the G string', strikeSrc: 'PHYS-ET' },
  },
  setting: {
    items: [
      { id: 'violin', label: 'the violin and the violinist', short: 'VIOLIN', note: 'Held under the chin on the left shoulder, the scroll forward and to the left. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'violin/GEOMETRY_PROPOSAL.md §4 (drawing defaults)' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'bow', label: 'the bow’s sweep and the bow arm', short: 'BOW', note: 'The bow crosses the strings near the bridge and travels its whole length. When a stroke reaches the tip of the bow, the player’s hand is out in front and to the right. When the hand is back near the strings, at the frog (the end the hand holds), the tip of the bow reaches over the left shoulder. The bow arm swings with the bow. No mic, stand or cable goes there.', prov: { kind: 'illustrative', reason: 'violin/GEOMETRY_PROPOSAL.md §3 bow envelope' }, tag: 'KEEP CLEAR', scene: 'kit' },
      { id: 'head', label: 'the player’s head', short: 'HEAD', note: 'The jaw rests on the chin rest. A close mic points away from the face — breath noise is easy to catch.', prov: { kind: 'illustrative', reason: 'proposal head sphere r 110' }, tag: 'KEEP CLEAR', scene: 'kit' },
      { id: 'stand', label: 'the music stand', short: 'MUSIC STAND', note: 'In front of the player. They must see the music — and the conductor or the other players: a mic stand should not block that line.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SIGHT LINE', scene: 'kit' },
      { id: 'violin2', label: 'another violin beside the player', short: 'VIOLIN 2', note: 'In a section or a quartet another violin sits close by; a close mic on your violin hears it too.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL', scene: 'kit' },
      { id: 'viola', label: 'a viola across the group', short: 'VIOLA', note: 'Farther away, but still heard by the violin’s mic.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL', scene: 'kit' },
      { id: 'wedge', label: 'the player’s wedge (monitor)', short: 'WEDGE', note: 'On a stage, a floor monitor sits in front and faces back at the player. It is loud, and close to a violin mic.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'another player’s wedge', short: 'SIDE WEDGE', note: 'Off to one side, facing another player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Live, the audience already hears the acoustic violin; the PA adds what the room needs.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage' },
      { id: 'main', label: 'a main pair for the group', short: 'MAIN PAIR', note: 'In a recording of a group, a main pair hears the whole ensemble; a violin mic is a spot mic: it sits closer to one player and supports the main pair.', prov: { kind: 'illustrative', reason: 'a generic main pair' }, tag: 'MAIN PAIR', scene: 'studio' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'No wedges on the floor; a good room is part of a solo violin’s sound.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors on the floor feed the players, the PA faces the audience, and the band is loud. A fiddler moves and steps up for solos. A closer, aimed mic — or a miniature that moves with the violin — helps reduce stage spill and feedback.',
    studio: 'STUDIO: no wedges, a room that may sound good, and time to try again whenever the player stops. A mic a modest distance away can pick up the whole violin and the room; in a group, a main pair may already do that.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic violin setup for a studio solo and for a live fiddle, describe an alternative position, and explain what would justify a second mic. With a real violin and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'posture', label: 'Player', kind: 'choice', choices: ['standing', 'seated'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser, cardioid', 'small condenser, omni', 'miniature on a clip or holder', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance from the bridge (or name another part)', kind: 'text' },
      { id: 'notes', label: 'What you heard (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The violin’s height above the floor (under the chin at about 1.45 m standing, 450 mm lower seated) and its 45° / 10° / 30° hold — drawing defaults — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'Middle and upper bout widths, stop (195 mm), string length (328), bridge height and width, arching, the fingerboard and the bow length (750) — drawing defaults; the body length and lower bout are museum violins used as a modern size.', dims: [] },
    { text: 'The bow’s sweep (±25° for the string crossings), the bow hand, the bow arm, the left hand and the player’s head — illustrative envelopes; the player’s body and the chair (seated) are drawn from the proposal’s head and tail positions.', dims: [] },
    { text: 'The 0.5–1.2 m front distance is the lesson’s own trial; the side zone’s 5–10 cm reads “a few inches”; the clip and holder distances — drawing defaults.', dims: [] },
    { text: 'The miniature’s capsule and gooseneck reach, the small condenser’s diameter, and whether a body clip fits this violin’s depth (rib 30 mm plus the arching) — drawing defaults to check on the real instrument.', dims: [] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules; the stand distances in particular are modest suggestions. Every violin, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one player in a typical hold, the bow’s sweep as a keep-clear area that appears as the mic comes close, mic patterns and the two-mic comb filter as textbook shapes, and string and body motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped, and only with their agreement.',
  copy: VIOLIN_COPY,
};
