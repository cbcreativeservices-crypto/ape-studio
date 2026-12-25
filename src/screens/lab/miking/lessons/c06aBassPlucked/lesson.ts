/**
 * C06a UPRIGHT BASS, PLUCKED — the lesson's pages as DATA (blueprint §7).
 * The words come from the owner's lesson (docs/labs/miking/source_text/
 * Upright-Bass-Plucked-Miking-Technique.txt, cited "L<n>" in COMMENTS only)
 * with the fixes logged in docs/labs/miking/CORRECTIONS_LOG.md (UB-01 …)
 * applied: "above the bridge" made concrete (UB-01), the under-bridge spot
 * drawn behind the bridge between the strings and the top (UB-02), the old
 * foam-wrapped practice noted but not taught (UB-03).
 *
 * OWNER RULING 2026-10-04 — suggested starting points, never dogma; no
 * source, brand or model in learner text; no badges.
 */
import type { DiagnosticItem, Lesson, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, clearReason, docReason, gainCheck, hearingCheck, hearingDiag, hollowSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, type Words } from '../shared/bowed/bowedItems.ts';
import { BASS_PLUCK, BASS_PLUCK_MODEL } from '../shared/bowed/bass.ts';
import { bassCopy, bassSetting } from '../shared/bowed/bassWords.ts';
import { BASS_PLUCK_ZONES } from './model.ts';

const W: Words = { noun: 'bass', player: 'bassist', moving: 'the plucking hand' };
const P = 'ubp';

const pages: LessonPages = {
  instrument: {
    title: 'Meet the double bass',
    goal: 'Get to know the upright (double) bass — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone. This lesson covers the plucked bass; the bowed bass has its own lesson.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The fingers pull the strings and let go; the bridge carries their vibration into the large hollow body. The bassist stands (or sits on a tall stool) behind it, and the bass is heavy, valuable and easy to knock over.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a plucked string becomes sound — the pull and release, the rocking bridge, the top and back — and where the sound leaves the bass.',
    credit: { scenarios: [`${P}.snd.1`, `${P}.snd.2`, `${P}.snd.3`], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'The pluck is the attack; the low fundamental, the harmonics and the body ring on and die away. The low notes, the finger attack and the body of the sound leave the bass from different places, so a mic needs both the lows and the detail.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the bass sits and what is around it: the bassist behind it, the hands, the endpin, the feet, the drums and the piano. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: [`${P}.set.1`, `${P}.set.2`, `${P}.set.3`], note: 'Answer the three checks.' },
    takeaway: 'The hands work the strings above the bridge and along the neck; the endpin and the feet share the floor with your stand, and that stand must never be able to tip onto the bass. Ask the bassist first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the plucked bass by its properties — pattern, power, size and mount — not by its brand, and know what a pickup is (and is not).',
    credit: { scenarios: [`${P}.mic.1`, `${P}.mic.2`, `${P}.mic.3`, `${P}.mic.4`, `${P}.rec.1`], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A stand mic in front gives the natural bass; a miniature mic clipped to the strings moves with the bass and keeps its distance; a pickup is a separate electrical path, not a microphone. Check the lows AND the detail.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — out in front of the strings, a little above the bridge — then move the mic higher, lower and to an f-hole, and see what changes.',
    credit: { scenarios: [`${P}.place.1`, `${P}.place.2`, `${P}.place.3`, `${P}.rec.2`], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: '“Just above the bridge” means out in front of the strings, a little higher than the bridge — not on it. A stand mic in front and a small mic under the strings are in two different places, so a distance for one does not work for the other.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the drum kit — and know why the bass body still reflects the kit into the mic, and what a pickup adds on a loud stage.',
    credit: { scenarios: [`${P}.ctx.1`, `${P}.ctx.2`, `${P}.ctx.studio`, `${P}.rec.3`], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the kit sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'Rejection is often weakest in the lows, and the bass body reflects the kit into the mic. On a loud stage a pickup carries the low end and the mic adds detail as far as feedback allows — each on its own channel.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a close mic and a farther mic on one bass can lose body when they are mixed together, how the difference in arrival time decides which frequencies cancel (the comb notches), and what the polarity switch does and does not change.',
    credit: { scenarios: [`${P}.two.1`, `${P}.two.2`, `${P}.two.3`, `${P}.two.4`], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics at different distances hear the bass at different times: some frequencies cancel, and the delay decides which ones. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Diagnose the source, the room and the monitoring before a large low-frequency boost or cut: one boomy note is often the room.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one bass mic in the right order, choose and explain one setup for a studio and one for a stage, and say when a second mic or a pickup is worth adding.',
    credit: { scenarios: [`${P}.prac.order`, `${P}.prac.gain`, `${P}.prac.setup1`, `${P}.prac.setup2`, `${P}.prac.3`, `${P}.mix.1`, `${P}.mix.2`, `${P}.mix.3`], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real bass.' },
    takeaway: 'To pass, keep safe clearance from the hands and the endpin, keep the bass safe from a tipping stand, check power and level correctly, give reasons for the pattern and the pickup, and explain polarity versus delay correctly. More than one setup can pass.',
  },
};

/*
 * THE CHECKS. Lesson lines in comments only: snd L4, L6 · set L6, L65 ·
 * mic L9, L29, L35, L36 · place L9, L31 · ctx L32, L35, L37 · two L33, L38 ·
 * prac / mix L7, L35-L38, L65-L71.
 */
const scenarios: MikingScenario[] = [
  {
    id: `${P}.snd.1`,
    page: 'sound',
    prompt: 'A four-string bass’s open E is about 41 Hz. What does that mean for the mic and the channel?',
    options: ['Only the lows matter: a bass mic needs no high frequencies at all', 'Nothing: at 41 Hz a microphone cannot pick up the note, so the channel does not matter', 'They must keep the lows — and the detail that makes the pitch clear'],
    correct: 'They must keep the lows — and the detail that makes the pitch clear',
    explain: 'A bass mic must capture the low notes AND the high-frequency detail. The harmonics, the finger attack and the room all affect how clearly the pitch is heard.',
    why: {
      'Only the lows matter: a bass mic needs no high frequencies at all': 'The pitch and the pluck live in the harmonics; without them the bass is a blur.',
      'Nothing: at 41 Hz a microphone cannot pick up the note, so the channel does not matter': 'Many mics reach that low; check the actual mic and channel.',
    },
  },
  {
    id: `${P}.snd.2`,
    page: 'sound',
    prompt: 'What happens to a plucked string once the finger lets go?',
    options: ['It stops at once, because nothing keeps pulling it after release', 'It swings back and rings; the corner the finger made splits in two', 'It keeps the exact triangle the finger gave it until it is damped'],
    correct: 'It swings back and rings; the corner the finger made splits in two',
    explain: 'Released, the corner of the pulled triangle splits into two, which run apart along the string and back. The string rings on, and that ringing is the body of the sound. With nothing to keep it going, the note dies away.',
    why: {
      'It stops at once, because nothing keeps pulling it after release': 'It rings on after release; nothing keeps it going, so it fades — but not at once.',
      'It keeps the exact triangle the finger gave it until it is damped': 'The shape changes at once into two traveling corners; half a cycle later they form the triangle again, but mirrored.',
    },
  },
  {
    id: `${P}.snd.3`,
    page: 'sound',
    prompt: 'A mic near one f-hole of the bass tends to give…',
    options: ['Only the finger attack, with the low end filtered out', 'More level and body — and maybe one resonance that sounds too strong', 'The whole bass evenly, just as a room mic farther back would hear it'],
    correct: 'More level and body — and maybe one resonance that sounds too strong',
    explain: 'Near an f-hole there is more output and low-mid body; one spot can also make a single resonance sound too strong. A mic aimed at the bridge picks up more of the pluck.',
    why: {
      'Only the finger attack, with the low end filtered out': 'The f-hole tends to add body, not remove it.',
      'The whole bass evenly, just as a room mic farther back would hear it': 'Close to one spot, the mic hears that spot. Farther back, it hears the whole instrument blended.',
    },
  },
  hearingCheck(`${P}.set.1`, W),
  {
    id: `${P}.set.2`,
    page: 'setting',
    prompt: 'Where must a mic stand never go around an upright bass?',
    options: ['In front of the bass, where the audience can see the stand and its cable', 'Beside the bassist’s amp, where the cable is shortest', 'Anywhere it could tip onto the bass, or by the endpin and feet'],
    correct: 'Anywhere it could tip onto the bass, or by the endpin and feet',
    explain: 'A bass is valuable, heavy and unstable if bumped. Keep stands and cables away from the endpin and the feet, and never where a falling stand could reach the instrument.',
    why: {
      'In front of the bass, where the audience can see the stand and its cable': 'In front is where a stand mic usually goes — placed so it cannot fall onto the bass.',
      'Beside the bassist’s amp, where the cable is shortest': 'The cable route matters, but think first about what a falling stand could hit.',
    },
  },
  {
    id: `${P}.set.3`,
    page: 'setting',
    prompt: 'Before placing a mic, what do you ask the bassist to play?',
    options: ['One long low E, to set the level for the whole show', 'Nothing: a starting point does not depend on what the bassist plays', 'Low notes, higher walking lines, accents, soft notes and any slap'],
    correct: 'Low notes, higher walking lines, accents, soft notes and any slap',
    explain: 'Set gain for the peaks, not the first gentle note, and listen across the range. Ask about the pickup, the bassist’s posture, the room and the players nearby too.',
    why: {
      'One long low E, to set the level for the whole show': 'One note shows neither the accents’ peaks nor the higher notes’ detail.',
      'Nothing: a starting point does not depend on what the bassist plays': 'A starting point is where to begin; the playing decides where you end up.',
    },
  },
  {
    id: `${P}.rec.1`,
    page: 'microphone',
    prompt: 'FROM EARLIER · Where do the bass’s low notes, finger sounds and fullness come from?',
    options: ['All from one spot, the bridge, where the whole sound begins and leaves', 'Different places: the strings, the bridge, the body, the f-holes', 'Only from the f-holes, which work like a loudspeaker'],
    correct: 'Different places: the strings, the bridge, the body, the f-holes',
    explain: 'Low fundamentals, harmonics, fingerboard sounds and the room sound come from different places — which is why a mic’s position changes the balance so much.',
    why: {
      'All from one spot, the bridge, where the whole sound begins and leaves': 'The bridge passes the vibration on; the sound leaves from the whole body.',
      'Only from the f-holes, which work like a loudspeaker': 'The f-holes add body, but the top and back of the bass give off most of the sound.',
    },
  },
  {
    id: `${P}.mic.1`,
    page: 'microphone',
    prompt: 'What is a bass pickup, compared with a microphone?',
    options: ['A small microphone hidden inside the bass', 'A separate electrical path — not a mic hearing the air', 'A microphone with a stronger low end than a stand mic has'],
    correct: 'A separate electrical path — not a mic hearing the air',
    explain: 'A pickup turns the vibration into an electrical signal directly; it does not hear airborne sound. Give the pickup the kind of input or preamp it needs, and keep it on its own channel.',
    why: {
      'A small microphone hidden inside the bass': 'A pickup is not a microphone; it senses the vibration, not the air.',
      'A microphone with a stronger low end than a stand mic has': 'It is a different kind of path, not a stronger mic.',
    },
  },
  {
    id: `${P}.mic.2`,
    page: 'microphone',
    prompt: 'A directional mic very close to the bass sounds boomy. A likely reason?',
    options: ['The omni pattern is collecting the room’s bass from all around it', 'Proximity effect: a directional mic up close lifts the lows', 'The strings are too thick for the mic to hear'],
    correct: 'Proximity effect: a directional mic up close lifts the lows',
    explain: 'A directional mic boosts the lows when it is very close; an omni does not have this boost, but it hears more of the room. Move the mic back or change its angle before you make a big EQ cut.',
    why: {
      'The omni pattern is collecting the room’s bass from all around it': 'The mic here is directional. The extra low end it picks up so close is the proximity effect.',
      'The strings are too thick for the mic to hear': 'String size is not the issue; the close distance is.',
    },
  },
  {
    id: `${P}.mic.3`,
    page: 'microphone',
    prompt: 'Why might a miniature mic on the strings below the bridge suit a moving bassist?',
    options: ['Its clip stops it from hearing the drums and the rest of the stage', 'It moves with the bass, keeping one distance from the strings', 'It needs no phantom power, so a plain line input will do'],
    correct: 'It moves with the bass, keeping one distance from the strings',
    explain: 'A clip made for the bass grips the two outer strings below the bridge and carries the capsule with the instrument. It still hears the stage, and because it is so close it hears mostly one part of the bass.',
    why: {
      'Its clip stops it from hearing the drums and the rest of the stage': 'A clip is a mount, not a pattern: the mic still hears the stage.',
      'It needs no phantom power, so a plain line input will do': 'This miniature condenser needs phantom power, through its adapter.',
    },
  },
  {
    id: `${P}.mic.4`,
    page: 'microphone',
    prompt: 'Is a large-diaphragm mic automatically better for a bass’s lows?',
    options: ['Yes: only a large diaphragm can capture a low E at full strength', 'No: check the actual mic’s specifications and its position', 'Yes, as long as it is placed at an f-hole'],
    correct: 'No: check the actual mic’s specifications and its position',
    explain: 'Diaphragm size does not decide low-frequency capture. The mic’s actual response, its pattern and where it sits do — check them, then listen.',
    why: {
      'Yes: only a large diaphragm can capture a low E at full strength': 'Small mics can reach the low E too; check the real specifications.',
      'Yes, as long as it is placed at an f-hole': 'An f-hole adds body to any mic; it does not make size the deciding factor.',
    },
  },
  {
    id: `${P}.place.1`,
    page: 'placement',
    prompt: 'A starting point says “15–30 cm out in front, just above the bridge”. Where is the mic?',
    options: ['Clipped onto the bridge, at its top edge', 'In front of the strings, a little higher than the bridge', 'Under the strings, in the gap between the bridge and the arched top'],
    correct: 'In front of the strings, a little higher than the bridge',
    explain: '“Above the bridge” is a height on the instrument’s face — a little up the strings from the bridge — with the mic 15–30 cm out in front. No mic goes on the bridge.',
    why: {
      'Clipped onto the bridge, at its top edge': 'Never clip a mic to the bridge: the clip can damp the bridge’s vibration.',
      'Under the strings, in the gap between the bridge and the arched top': 'That is a different position: a small mic mounted on the strings, with distances of its own.',
    },
  },
  {
    id: `${P}.place.2`,
    page: 'placement',
    prompt: 'You move the mic a little higher, toward the fingerboard. What tends to change?',
    options: ['More low end, because the strings are longer there', 'Nothing: the height along the strings makes no difference', 'More finger attack and pitch definition; less body'],
    correct: 'More finger attack and pitch definition; less body',
    explain: 'Moving toward the fingerboard tends to bring out the fingers and the pitch. If the mic hears too small an area, the body thins out. Compare it with a lower position, aimed at the front of the bass’s body.',
    why: {
      'More low end, because the strings are longer there': 'A higher position tends to give more attack, not more low end.',
      'Nothing: the height along the strings makes no difference': 'Height changes the balance of attack and body — try it.',
    },
  },
  {
    id: `${P}.place.3`,
    page: 'placement',
    prompt: 'One mic is on a stand 20 cm in front of the bass. Another is under the strings, 20 cm from the bridge’s foot. Are they in the same position?',
    options: ['Yes: 20 cm is 20 cm, whatever holds the mic and whatever it is measured from', 'No: they are in different places, measured from different parts', 'Yes, as long as both are aimed at the bridge'],
    correct: 'No: they are in different places, measured from different parts',
    explain: 'A stand mic in front of the strings and a capsule mounted under them are different places measured from different parts. Choose one, then audition the other.',
    why: {
      'Yes: 20 cm is 20 cm, whatever holds the mic and whatever it is measured from': 'The number is the same, but it is measured from a different part, and the mic is in a different place.',
      'Yes, as long as both are aimed at the bridge': 'Aim is a separate check; the positions still differ.',
    },
  },
  {
    id: `${P}.rec.2`,
    page: 'placement',
    prompt: 'FROM EARLIER · What must a bass mic, its stand and its cable stay clear of?',
    options: ['The front of the bass, so the audience can see the instrument clearly', 'The piano, so the pianist can see the bassist', 'The hands, endpin and feet, and where a stand could tip onto the bass'],
    correct: 'The hands, endpin and feet, and where a stand could tip onto the bass',
    explain: 'Clearance comes first: the plucking hand above the bridge, the left hand along the neck, the floor around the endpin — and a stand placed so it cannot fall onto the bass.',
    why: {
      'The front of the bass, so the audience can see the instrument clearly': 'In front is where a stand mic usually goes — placed safely.',
      'The piano, so the pianist can see the bassist': 'Sight lines matter, but safety is about the hands, the floor and a falling stand.',
    },
  },
  {
    id: `${P}.ctx.1`,
    page: 'context',
    prompt: 'You aim a directional bass mic away from the drums, and the kit is still loud in it. Why?',
    options: ['The mic is faulty: aiming away removes the kit completely', 'The bass is too quiet, so the mic has stopped working', 'The bass body reflects the kit back into the mic’s front'],
    correct: 'The bass body reflects the kit back into the mic’s front',
    explain: 'The bass’s large surface reflects drum and PA sound toward the front of a mic aimed away from them. If the pattern alone fails, move the bassist, the drummer, the amp or the mic.',
    why: {
      'The mic is faulty: aiming away removes the kit completely': 'Rejection is partial — often least in the lows — and reflections arrive from the front.',
      'The bass is too quiet, so the mic has stopped working': 'The mic works; the kit reaches it by reflection and through its pattern.',
    },
  },
  {
    id: `${P}.ctx.2`,
    page: 'context',
    prompt: 'On a loud stage with a pickup installed, what is a common plan?',
    options: ['The mic alone, turned up until it is as loud as the rest of the band', 'Pickup and mic summed onto one channel to save inputs', 'Pickup for the low end; the mic for detail, as feedback allows'],
    correct: 'Pickup for the low end; the mic for detail, as feedback allows',
    explain: 'The pickup is often the main path, with dependable low end; the mic adds acoustic detail, up to the point where feedback starts. Keep them on separate channels so the mic can come down without losing the bass.',
    why: {
      'The mic alone, turned up until it is as loud as the rest of the band': 'On a loud stage a mic alone may not give enough level before feedback.',
      'Pickup and mic summed onto one channel to save inputs': 'With separate channels, the engineer can turn down a mic that is feeding back without losing the whole bass.',
    },
  },
  {
    id: `${P}.ctx.studio`,
    page: 'context',
    prompt: 'You have a good, isolated studio room and want a natural jazz bass sound. Why might you try an omni?',
    options: ['An omni rejects the room’s sound better than a cardioid aimed at the bass', 'A broad picture of the whole bass and the room, with no proximity lift', 'Only an omni works on a bass, so there is no other choice'],
    correct: 'A broad picture of the whole bass and the room, with no proximity lift',
    explain: 'In a favorable, isolated room an omni can capture the whole instrument broadly; a directional mic helps when isolation is needed. Also check how long low notes ring on in the room.',
    why: {
      'An omni rejects the room’s sound better than a cardioid aimed at the bass': 'An omni hears more of the room, not less.',
      'Only an omni works on a bass, so there is no other choice': 'Omni and directional mics can both work; the room and the isolation decide.',
    },
  },
  {
    id: `${P}.rec.3`,
    page: 'context',
    prompt: 'FROM EARLIER · A four-string bass’s lowest open note is about…',
    options: ['65 Hz, like a cello’s C', '196 Hz, like a violin’s G', '41 Hz, the open E'],
    correct: '41 Hz, the open E',
    explain: 'The open E is about 41 Hz (instruments with an extension or a fifth string go lower) — the region where patterns often reject least and rooms boom most.',
    why: {
      '65 Hz, like a cello’s C': 'That is the cello’s lowest; the bass goes lower.',
      '196 Hz, like a violin’s G': 'That is the violin’s lowest; the bass is far lower.',
    },
  },
  {
    id: `${P}.two.1`,
    page: 'twoMic',
    prompt: 'You mix a close mic and a far mic on the bass, and the body disappears. Why?',
    options: ['The far mic inverts the sound on its way there, so it cancels', 'Two mics on one source cancel each other’s low end in the sum, whatever the delay', 'They hear each note at different times, so some frequencies cancel'],
    correct: 'They hear each note at different times, so some frequencies cancel',
    explain: 'The farther mic hears each note later; some frequencies arrive out of step and cancel. Listen to each mic alone, then to both together in mono. Move or rebalance them, then compare polarity and timing.',
    why: {
      'The far mic inverts the sound on its way there, so it cancels': 'Distance delays a sound; it does not flip its polarity.',
      'Two mics on one source cancel each other’s low end in the sum, whatever the delay': 'It depends on the delay and the levels: some frequencies dip, others add.',
    },
  },
  polarityDelay(`${P}.two.2`),
  matchedLevels(`${P}.two.3`),
  {
    id: `${P}.two.4`,
    page: 'twoMic',
    prompt: 'A pickup and a mic on the bass sound hollow together. What do you try first?',
    options: ['Flip the pickup’s polarity and leave it that way for the show', 'Boost the low end on both channels until the body comes back', 'Hear each alone, sum in mono, move or rebalance — then polarity'],
    correct: 'Hear each alone, sum in mono, move or rebalance — then polarity',
    explain: 'The mic hears airborne sound later than the pickup, and the electronics add a phase shift of their own. Try placement and balance first; a polarity button cannot align every frequency.',
    why: {
      'Flip the pickup’s polarity and leave it that way for the show': 'Flipping polarity is worth a try, but it cannot remove a delay.',
      'Boost the low end on both channels until the body comes back': 'EQ cannot bring back the frequencies that cancel when the two signals are mixed.',
    },
  },
  gainCheck(`${P}.prac.gain`, W),
  {
    id: `${P}.prac.3`,
    page: 'practice',
    prompt: 'What would justify adding a second bass path — a room mic, or a pickup beside the mic?',
    options: ['Two channels give the mix engineer more options to choose from later on', 'A clear purpose, each path working alone, and the pair working in mono', 'A bass needs a pickup and a mic together, whatever the room or stage'],
    correct: 'A clear purpose, each path working alone, and the pair working in mono',
    explain: 'A strong single-mic sound is the reference. A second path is worth adding when it brings something new — level on a loud stage, space in a room — and the pair still works in mono.',
    why: {
      'Two channels give the mix engineer more options to choose from later on': 'More paths add spill and the need to check how they combine. A second path should make the sound better.',
      'A bass needs a pickup and a mic together, whatever the room or stage': 'In a quiet room one mic can capture the whole bass.',
    },
  },
  {
    id: `${P}.mix.1`,
    page: 'practice',
    prompt: 'A starting point reads “about 4–11 cm from the bridge’s foot”. What is it measured from?',
    options: ['The strings just above the bridge', 'The front edge of the fingerboard', 'The bridge’s foot, on the top'],
    correct: 'The bridge’s foot, on the top',
    explain: 'Always measure from the part the starting point names. For the same mic spot, the bridge’s foot, the strings above the bridge and the fingerboard each give a different number.',
    why: {
      'The strings just above the bridge': 'That is the stand mic’s reference, not this one’s.',
      'The front edge of the fingerboard': 'The fingerboard is not what this starting point names.',
    },
  },
  nullOnPaper(`${P}.mix.2`, 'drum kit'),
  removeDelay(`${P}.mix.3`),
];

const symptoms: Symptom[] = [
  {
    id: `${P}.sym.boom`,
    observation: 'Low notes boom unevenly',
    firstChecks: 'Is the mic on an f-hole, or is it a room mode? Shift the position and check several notes and the room.',
    options: ['Cut all the low end, so that no note can boom at all', 'Move the mic right up to the f-hole for more control', 'An f-hole or a room mode: move the mic, and check several notes'],
    correct: 'An f-hole or a room mode: move the mic, and check several notes',
    explain: 'A low note can boom from a local resonance or from the room. Move the mic (or the bass) and compare several notes before a large cut that thins every note.',
    why: {
      'Cut all the low end, so that no note can boom at all': 'A broad cut removes the fundamentals the music needs.',
      'Move the mic right up to the f-hole for more control': 'Closer to the f-hole usually adds more boom.',
    },
  },
  {
    id: `${P}.sym.attack`,
    observation: 'All finger attack, little body',
    firstChecks: 'Is the capsule too high or too close to the fingerboard? Include the bridge and top, or a broader frontal view.',
    options: ['Boost the low end on the channel until the body returns', 'Ask the bassist to pluck more softly for the rest of the set', 'Too high or near the fingerboard: move down toward the bridge'],
    correct: 'Too high or near the fingerboard: move down toward the bridge',
    explain: 'Near the fingerboard the fingers dominate. Moving down toward the bridge and the top, or back for a broader view, brings the body back.',
    why: {
      'Boost the low end on the channel until the body returns': 'EQ cannot put back what the position misses. Move the mic first.',
      'Ask the bassist to pluck more softly for the rest of the set': 'The playing is the bassist’s; the mic’s position is yours to change.',
    },
  },
  {
    id: `${P}.sym.mud`,
    observation: 'Muddy, with an unclear pitch',
    firstChecks: 'Is the mic extremely close, or the room decaying slowly? Compare distance, pattern and the room position.',
    options: ['Very close, or a ringing room: compare distance, pattern, room', 'Boost the high frequencies until the pitch comes through', 'Swap to the largest mic you have, for a clearer low end'],
    correct: 'Very close, or a ringing room: compare distance, pattern, room',
    explain: 'Very close directional mics add low end; a room where the notes ring on too long smears them together. Change the distance, the pattern or the bass’s place in the room first.',
    why: {
      'Boost the high frequencies until the pitch comes through': 'Boosting the highs also brings up noise and spill; the cause is the distance or the room.',
      'Swap to the largest mic you have, for a clearer low end': 'A larger mic does not clear up a muddy position.',
    },
  },
  {
    id: `${P}.sym.drums`,
    observation: 'Drum bleed dominates',
    firstChecks: 'Is the bass reflecting the kit into the mic? Reposition the bass, the drums or the mic; use rejection and a pickup.',
    options: ['Turn the bass channel up until the bass covers the drums in that mic', 'Reflections off the bass: move people or mics, re-aim, add a pickup', 'Swap to an omni, which hears the drums less'],
    correct: 'Reflections off the bass: move people or mics, re-aim, add a pickup',
    explain: 'The bass body reflects the kit into the mic. Rearranging the players, aiming the rejection, and using a pickup for the low end all help.',
    why: {
      'Turn the bass channel up until the bass covers the drums in that mic': 'More gain raises the drums in that mic too.',
      'Swap to an omni, which hears the drums less': 'An omni hears everything, the drums included.',
    },
  },
  {
    id: `${P}.sym.feedback`,
    observation: 'Feedback on stage',
    firstChecks: 'Which channel and which speaker excite the body? Lower the offending level and revise the monitor, amp and mic geometry.',
    options: ['Cut all the low end on both bass channels at once, to stop the ring', 'Turn down the channel that feeds back; move the monitor, amp or mic', 'Boost the bass channel so the note covers the ring'],
    correct: 'Turn down the channel that feeds back; move the monitor, amp or mic',
    explain: 'A resonant bass can feed back acoustically. Turn down the channel that feeds back, move the speaker, the bass or the mic, use fewer open mics, and check the pickup channel separately. Avoid uncontrolled feedback.',
    why: {
      'Cut all the low end on both bass channels at once, to stop the ring': 'A broad cut removes musical fundamentals; find the narrow problem and its cause.',
      'Boost the bass channel so the note covers the ring': 'More gain makes the feedback worse. Lower the gain first.',
    },
  },
  hollowSymptom(`${P}.sym.hollow`),
];

const orderTasks: OrderTask[] = [
  {
    id: `${P}.prac.order`,
    page: 'practice',
    prompt: 'Tap the steps of a one-mic plucked-bass setup in the order you would do them.',
    steps: [
      { text: 'Ask the bassist: lowest notes, posture, pluck style, any pickup; hear the room', early: 'Start with the player, the instrument and the room.' },
      { text: 'Plan a safe stand and cable route, away from the endpin and the feet', early: 'Know where a stand can go safely before choosing one.' },
      { text: 'Choose the mic and a stable stand, or an approved clip', early: 'Choose once you know the sound and the space.' },
      { text: 'With the bassist stopped, place the mic in front of the strings, just above the bridge', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set input gain on the peaks — accents and slaps — with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare a little higher, a little lower and near an f-hole, one change at a time', early: 'Compare only once the level is set safely.' },
      { text: 'Check again that the stand is secure and cannot tip onto the bass', early: 'The stand must be secure from the start, but this final check comes last. Then watch the bassist’s whole motion again.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring. Set the gain for the peaks, not the first gentle note.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: `${P}.prac.setup1`,
    page: 'practice',
    brief: 'BRIEF 1 · Studio, a natural jazz walking bass in a good isolated room. One channel, phantom available.',
    setups: [
      { id: 'a', label: 'Small condenser 15–30 cm in front of the strings, just above the bridge', ok: true, power: 'phantom', feedback: 'A suggested starting point: note, body and finger together. Then try a little higher and a little lower.' },
      { id: 'b', label: 'An omni in front at a moderate distance, for the whole bass and the room', ok: true, power: 'phantom', feedback: 'A fair studio choice in a good isolated room: an omni has no proximity lift.' },
      { id: 'c', label: 'A mic pushed into the f-hole for the most bass', ok: false, power: 'phantom', feedback: 'Never put anything into an f-hole. A mic at one opening can also make a single resonance sound too strong.' },
      { id: 'd', label: 'A clip pressed onto the bridge for the most definition', ok: false, power: 'phantom', feedback: 'Never put a clip on the bridge: it can hold back the bridge’s vibration and damage the instrument.' },
      { id: 'e', label: 'A foam-wrapped mic wedged between the tailpiece and the body', ok: false, power: 'phantom', feedback: 'An improvised wedge presses on the instrument. Use a mount made for the bass, with the owner’s agreement.' },
    ],
    reasons: [docReason('the strings just above the bridge'), clearReason('the hands, the endpin and the feet, and the stand cannot tip onto the bass'), POWER_REASON, { id: 'r.room', label: 'The good, isolated room is worth hearing', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON('bass'), LOUD_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a sensible starting point measured from the part it names, clearance and stability, and the power the mic needs.',
  },
  {
    id: `${P}.prac.setup2`,
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage with drums beside the bass. A pickup is installed; one mic channel and one pickup channel; phantom available.',
    setups: [
      { id: 'a', label: 'Pickup on its own channel for the low end; a miniature mic under the strings below the bridge for detail', ok: true, power: 'phantom', feedback: 'A common, sound plan: the pickup carries the lows, the mic adds detail as feedback allows.' },
      { id: 'b', label: 'Pickup on its own channel; a low-profile mic at the treble (G-string) f-hole, checked for feedback', ok: true, power: 'phantom', feedback: 'A suggested live spot — never on the bridge — with the pickup carrying the lows.' },
      { id: 'c', label: 'Pickup and mic summed onto one channel', ok: false, power: 'phantom', feedback: 'Keep them separate, so you can turn down a mic that is feeding back without losing the bass.' },
      { id: 'd', label: 'The mic alone, 1 m in front, turned up to the band’s level', ok: false, power: 'phantom', feedback: 'On a loud stage a distant mic alone feeds back before it is loud enough.' },
      { id: 'e', label: 'A clip on the bridge, so the mic gets the strongest vibration', ok: false, power: 'phantom', feedback: 'Never put a clip on the bridge: it can hold back the bridge’s vibration.' },
    ],
    reasons: [docReason('the bridge’s foot or the f-hole'), clearReason('the hands, the endpin, the feet and the bridge'), POWER_REASON, { id: 'r.split', label: 'Separate channels let the mic come down without losing the bass', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON('bass'), { id: 'r.polarity', label: 'Flip the pickup’s polarity: that always fixes the blend', role: 'wrong', feedback: 'Polarity is a check after placement and balance; it cannot align every frequency.' }],
    explain: 'Two plans pass. What counts is the reasoning: a mic mount that stays off the bridge, the pickup and the mic on separate channels, clearance, and the power the mic needs.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: once the finger lets go, what does the string do?', options: ['It stops at once', 'It swings back and rings on', 'It holds its pulled shape'], after: 'Now go EVENT by EVENT (or PLAY ONCE) and watch the string, the bridge and the top.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic a little higher, toward the fingerboard. What changes?', options: ['More finger sound and clearer pitch', 'More body', 'It depends on this bass'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The drum kit sits off to the bassist’s right. Will aiming the mic away remove it?', options: ['Yes, completely', 'Partly — often least in the lows', 'No difference at all'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'Which of these should never have a mic or clip clamped to it?',
    options: ['The bridge', 'The two outer strings below the bridge', 'A stable stand in front of the bass'],
    correct: 'The bridge',
    explain: 'A mic or clip clamped to the bridge can hold back the bridge’s vibration. A clip made for the bass grips the strings below it instead; pickups made to fit the bridge’s wings (its side cut-outs) are a different case.',
    why: {
      'The two outer strings below the bridge': 'That is where a bass clip is made to attach — with the owner’s agreement.',
      'A stable stand in front of the bass': 'A stand in front is fine, placed so it cannot tip onto the bass.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What holds the bass up off the floor?',
    options: ['The endpin, a metal spike at the bottom', 'The bridge, pressing on the top', 'The tailpiece, hooked to the floor'],
    correct: 'The endpin, a metal spike at the bottom',
    explain: 'The endpin rests on the floor; keep stands, cables and feet clear of its point.',
    why: {
      'The bridge, pressing on the top': 'The bridge carries the strings; the endpin holds the bass up.',
      'The tailpiece, hooked to the floor': 'The tailpiece anchors the strings; it never touches the floor.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'A four-string bass’s lowest open note is about…',
    options: ['41 Hz', '131 Hz', '196 Hz'],
    correct: '41 Hz',
    explain: 'The open E is about 41 Hz; a mic and channel must keep the lows — and the detail above them.',
    why: {
      '131 Hz': 'That is a viola’s low C.',
      '196 Hz': 'That is a violin’s low G.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Once the finger releases a plucked string…',
    options: ['It rings on and slowly dies away', 'It keeps sounding at the same level', 'It stops as soon as it is let go'],
    correct: 'It rings on and slowly dies away',
    explain: 'Nothing keeps a plucked string going: after the attack it rings and fades. That ring is the body of the note.',
    why: {
      'It keeps sounding at the same level': 'That is a bowed string, fed by the bow.',
      'It stops as soon as it is let go': 'It rings on after release; it fades, but not at once.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'Where must a stand never be placed around an upright bass?',
    options: ['Where it could tip onto the bass, or by the endpin and feet', 'In front of the bass, at a safe distance from the body', 'Somewhere the audience could see it from their seats'],
    correct: 'Where it could tip onto the bass, or by the endpin and feet',
    explain: 'A falling stand can damage a bass; the feet and the endpin share the floor with the stand. Clearance and stability come first.',
    why: {
      'In front of the bass, at a safe distance from the body': 'That is fine — placed so it cannot fall onto the bass.',
      'Somewhere the audience could see it from their seats': 'Looks matter less than safety.',
    },
  },
  hearingDiag('q.6', W),
];

const floorY = BASS_PLUCK.floorY;
const wedges: Wedge[] = [
  {
    id: 'drums',
    label: 'the drum kit, off to the bassist’s right',
    short: 'DRUMS',
    p: { x: -100, y: floorY, z: 1550 },
    lift: 650,
    faces: { x: 0, y: -1, z: 0 },
    note: 'The kit sits beside the bassist and is loud. The bass body reflects the kit’s sound even into a mic aimed away from it.',
    prov: { kind: 'illustrative', reason: 'a typical small-band layout; no source gives the position' },
    glyph: 'none',
  },
  {
    id: 'wedge',
    label: 'the bassist’s floor wedge, in front, facing back',
    short: 'WEDGE',
    p: { x: 1500, y: floorY, z: 150 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'In front, facing back at the bassist: point it so it does not drive the bass body or the mic.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' },
  },
];

export const C06A_LESSON: Lesson = {
  id: 'C06a',
  labId: 'strings',
  title: 'Upright Bass, Plucked',
  subtitle: 'In front just above the bridge, an f-hole, or a clip on the strings',
  noun: { one: 'bass', many: 'basses' },
  model: BASS_PLUCK_MODEL,
  micTypeIds: ['sdcCard', 'strMini'],
  zones: BASS_PLUCK_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'The upright (double) bass is the largest of the bowed string family, played standing or on a stool, its endpin on the floor. Four strings — E, A, D, G — run over a tall bridge to a pegbox with tuning machines. This lesson covers the plucked bass (pizzicato); the bowed bass has its own lesson.', src: 'DPA-DB' },
    { title: 'WHERE YOU MEET IT', text: 'You meet it in jazz above all, in small groups and big bands. You also hear it in folk, bluegrass, rockabilly, country and the orchestra. This lesson covers one bass in a studio, with a band on stage, and with a pickup alongside the mic.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'It is the foundation: walking lines, the pulse and the low end under everything. The note needs its fundamental, its body and the finger’s attack — and the player may also slap the strings against the fingerboard. Ask the bassist what the part does in the music.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'This lab draws a large bass — about 1.16 m of body and nearly 2 m tall — on its endpin. Its lowest open string, the E, is about 41 Hz; basses with an extension or a fifth string reach lower.', src: 'MET-EBERLE' },
  ],
  sound: {
    stages: [
      { title: 'The finger pulls the string', text: 'The plucking finger pulls the string sideways and stretches it. The string really moves only a few millimeters; the movement is drawn here many times larger.' },
      { title: 'Released, it swings back', text: 'Let go, the string swings back past its resting place and rings. Nothing keeps it going, so the note slowly dies away — unlike a bowed note.' },
      { title: 'The string rocks the bridge', text: 'The vibrating string pulls the top of the tall bridge from side to side, and the bridge rocks on its two feet.' },
      { title: 'The bridge drives the top', text: 'Under one foot the top moves in and out; under the other, the soundpost holds the top nearly still and passes the motion to the back. The large top, the back and the air inside all vibrate.' },
      { title: 'Sound leaves the body', text: 'Low fundamentals, harmonics, fingerboard sounds and the room sound come from different places: the whole body radiates, and air breathes through the f-holes. Where the mic sits decides the balance.' },
    ],
    attack: 'The attack is the start of the note: the finger’s pluck, and any slap. It is strongest at the strings above the bridge. A mic higher toward the fingerboard tends to hear more of it.',
    body: 'After the pluck, the strings, the bridge, the body and the air inside ring on and fade away. The low fundamentals and the harmonics leave from the whole instrument and the f-holes. This is what tends to happen; basses vary.',
    head: { diameterMm: 0, rods: 0, label: 'the E string', strikeSrc: 'PHYS-ET' },
  },
  setting: {
    items: bassSetting('pluck'),
    stage: 'LIVE: the bass shares the stage with drums, an amp and wedges, and the PA carries most of it. A pickup often carries the low end; a mic adds the acoustic detail as far as feedback allows — on its own channel.',
    studio: 'STUDIO: there are no wedges, but the mic hears the room. Check for room modes, which can make one low note boom. In a good isolated room one mic in front, or an omni, can carry the whole bass.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic plucked-bass setup for a studio and a stage, explain the pickup’s role, and say when a second mic or a pickup is worth adding. With a real bass and the bassist’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'pickup', label: 'Pickup', kind: 'choice', choices: ['none', 'installed, used', 'installed, not used'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser, cardioid', 'small condenser, omni', 'miniature on a clip', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, from which part', kind: 'text' },
      { id: 'notes', label: 'What you heard (in your own words)', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The bass’s height above the floor (endpin 250 mm, a 15° lean back; the proposal’s 20° turn left out) — drawing defaults — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The bass is drawn at one large museum instrument’s size (body 1162 mm, string length 1115); modern basses are often smaller. Stop (665), bridge height (160), arching and the fingerboard are drawing defaults.', dims: [] },
    { text: 'The plucking hand’s envelope (60–300 mm above the bridge, ±60), the left hand, the player’s body and where the bassist stands (drawn from the instrument: the bass’s back against the player) — illustrative.', dims: [] },
    { text: '“Just above the bridge” read as 6–15 cm up the strings, 15–30 cm out in front; the f-hole’s “a few inches” as 5–10 cm; the clip distances — drawing defaults.', dims: [] },
    { text: 'The miniature’s capsule and gooseneck reach, and the small condenser’s diameter — drawing defaults.', dims: [] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every bass, bassist and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one bassist in a typical stance, the hands’ space, mic patterns and the two-mic comb filter as textbook shapes, and string and body motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the bassist stopped, only with their agreement — and never where a stand could fall onto the bass.',
  copy: bassCopy('pluck', { worked: 'ub.front', context: 'ub.front', twoA: 'ub.under', twoB: 'ub.front', prefix: P, studioId: `${P}.ctx.studio` }),
};
