/**
 * A06 FLUTE (metal and wooden) — the lesson's pages as DATA (blueprint §7).
 * The words come from the owner's lesson (docs/labs/miking/source_text/
 * Flute-Miking-Technique-Metal-and-Wooden.txt, "L<n>" in COMMENTS only) with
 * the fixes in CORRECTIONS_LOG.md (A6-01 …) applied: DPA's aim is "halfway
 * between the mouthpiece and the left hand" (the lesson's "embouchure" is the
 * same point); Shure's behind-head row and MDAT's 2–4 ft added; the open foot
 * and the open holes radiate as well as the embouchure (PL-2010).
 *
 * "Identify the design first" (L80): the variant is the DESIGN — a metal
 * concert flute, a wooden keyed concert flute, a simple-system wooden flute.
 *
 * OWNER RULING 2026-10-04: suggested starting points, never dogma; no
 * source, brand or model in learner text; no badges.
 */
import type { DiagnosticItem, MikingScenario, OrderTask, LessonPages, PageContent, SourcePageId, SetupTask, Symptom, Wedge } from '../../engine/model/types.ts';
import type { LessonCopy } from '../../engine/model/copy.ts';
import { BRAND_REASON, LOUD_REASON, POWER_REASON, clearReason, clipThreatSymptom, colourSymptom, docReason, feedbackSymptom, firstHoleCheck, gainCheck, hearingCheck, hearingDiag, keyNoiseSymptom, matchedLevels, nullOnPaper, polarityDelay, removeDelay, superNull, type WindWords } from '../shared/woodwinds/windItems.ts';
import { windExtra, type WindLesson } from '../shared/woodwinds/windLesson.ts';
import { FLUTE_MODEL, LAYOUTS, SPEC } from './geometry.ts';
import { FLUTE_ZONES } from './model.ts';

const W: WindWords = { noun: 'flute', player: 'flutist', end: 'the foot', exciter: 'the embouchure hole', moving: 'the hands, the head’s turn and the flute’s swing' };

const pages: LessonPages = {
  instrument: {
    title: 'Meet the flute',
    goal: 'Get to know the transverse flute, metal or wooden, and its designs: what it is, where you meet it, what it does in the music, and its parts, before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'The player blows an air jet across the embouchure hole; the air column rings; the sound leaves from the embouchure hole and the first open holes. Identify the design first: a keyed metal or wooden concert flute, or a simple-system flute with open finger holes.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how an air jet becomes a flute note — the jet, the edge, the air column, the first open hole — and where the sound and the air leave.',
    credit: { scenarios: ['fl.snd.1', 'fl.snd.2', 'fl.snd.3'], interactive: 'soundPath', note: 'Step the sequence through to the end (or play it once), and answer the three checks.' },
    takeaway: 'Sound leaves from the embouchure hole for every note and from the first open hole, which moves as the fingering changes; the air jet blows straight out past the lips. A mic in the jet hears wind. These are tendencies, and flutes vary.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the flute sits: out to the player’s right, moving with the head, close to the hands, the air jet, the music stand and the section. Know what a stage and a studio add, and what to do before you place any mic.',
    credit: { scenarios: ['fl.set.1', 'fl.set.2', 'fl.set.3'], note: 'Answer the three checks.' },
    takeaway: 'The flute reaches out to the player’s right and moves with the head; the jet blows out past the lips. Keep the mic clear of all of it, ask the player first, and protect your hearing.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the flute by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['fl.mic.1', 'fl.mic.2', 'fl.mic.3', 'fl.rec.1'], note: 'Answer the four checks (one is a review of an earlier page).' },
    takeaway: 'A small condenser on a stand hears the flute from a chosen place; a headset or a clip on the foot moves with the player. All three need phantom power. Up close, an omni can be less sensitive to wind.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — close, between the lip plate and the left hand, off the air jet — then move the mic and see what changes.',
    credit: { scenarios: ['fl.place.1', 'fl.place.2', 'fl.place.3', 'fl.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module — it is there to read.' },
    takeaway: 'Close for detail, behind the head for less breath, a meter in front for the room, a headset or a clip for a moving player — each a place to begin, not a rule. Keep the capsule out of the air jet.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern’s rejection faces the player’s wedge — and know what a pattern cannot do, and why a studio solo and a loud stage need different choices.',
    credit: { scenarios: ['fl.ctx.1', 'fl.ctx.2', 'fl.ctx.studio', 'fl.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the wedge sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the three checks.' },
    takeaway: 'A cardioid rejects the most sound from directly behind it; a supercardioid rejects the most toward the rear, near 125° from its front. Real nulls are shallower than the picture shows, and no mic position alone prevents feedback.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'See why a close flute mic and a farther one (or a main pair) can sound hollow together, and what the polarity switch does and does not change.',
    credit: { scenarios: ['fl.two.1', 'fl.two.2', 'fl.two.3', 'fl.two.4'], interactive: 'polarityVsDelay', note: 'Flip polarity both ways AND move a mic so the delay changes, then answer the four checks.' },
    takeaway: 'Two mics at different distances hear the flute at different times: some frequencies cancel in the sum. Move or rebalance a mic first; flipping polarity turns the signal upside down, but it never removes a delay. Judge in mono, at matched levels.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the physical cause first — the air jet, where the mic points, its distance, the pattern, the mount — before reaching for tone controls or a windscreen.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one flute mic in the right order, choose and justify a setup for a studio solo and a moving player on a loud stage, and say what would justify a second mic.',
    credit: { scenarios: ['fl.prac.order', 'fl.prac.gain', 'fl.prac.setup1', 'fl.prac.setup2', 'fl.prac.3', 'fl.mix.1', 'fl.mix.2', 'fl.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional — it needs a real flute.' },
    takeaway: 'To pass: identify the design, keep the capsule off the air jet, stay clear of the head, hands and flute, use the right power and level, and explain polarity versus delay accurately. Choosing by the flute’s material or by brand does not pass. More than one setup can pass.',
  },
};

/* THE CHECKS. Lesson lines in comments only: fl.snd.* L6, PL-2010 ·
 * fl.set.* L7, L11, L12 · fl.mic.* L23, L28 · fl.place.* L14-L16 · fl.ctx.*
 * L27 · fl.two.* L25 · fl.prac.* / fl.mix.* L80-L84. */
const scenarios: MikingScenario[] = [
  {
    id: 'fl.snd.1',
    page: 'sound',
    prompt: 'Where does a flute’s sound leave the instrument?',
    options: ['Only from the foot, the open far end of the flute', 'The embouchure hole and the first open holes', 'Only from the lip plate, where the player blows'],
    correct: 'The embouchure hole and the first open holes',
    explain: 'The embouchure hole radiates for every note, and the air column lets the sound out at the first open holes — which move as the fingering changes. With every hole closed, the open foot joins in.',
    why: {
      'Only from the foot, the open far end of the flute': 'The open foot joins in only for the lowest notes, when every hole is closed. Most notes leave from the open holes and the embouchure hole.',
      'Only from the lip plate, where the player blows': 'The embouchure hole radiates — but so do the open holes along the body.',
    },
  },
  {
    id: 'fl.snd.2',
    page: 'sound',
    prompt: 'A mic sits right in front of the player’s lips, in the air jet. What will it catch most?',
    options: ['Only the high notes, as the jet carries no low ones', 'Nothing unusual: the jet is part of the tone', 'Wind gusts and pops along with the tone'],
    correct: 'Wind gusts and pops along with the tone',
    explain: 'The jet blows out past the lips across the embouchure hole; a capsule in it hears the turbulence as rumble and pops. Some breath is part of the flute’s character. Use angle and distance to choose how much of it you hear.',
    why: {
      'Only the high notes, as the jet carries no low ones': 'The jet is moving air, not a pitch: in a capsule it sounds like wind and pops, whatever the note.',
      'Nothing unusual: the jet is part of the tone': 'Breathy articulation is part of the sound; a jet blowing straight into a capsule is not.',
    },
  },
  firstHoleCheck('fl.snd.3', W),
  hearingCheck('fl.set.1', W),
  {
    id: 'fl.set.2',
    page: 'setting',
    prompt: 'On a simple-system wooden flute, can a clip go over a finger hole if it holds firmly?',
    options: ['Yes — a firm grip keeps the clip from slipping', 'Yes, if it is padded so it cannot scratch the wood', 'No — it would cover the hole the finger plays'],
    correct: 'No — it would cover the hole the finger plays',
    explain: 'A simple-system flute’s finger holes are open — the finger is the key. Nothing may cover a finger hole, bridge a joint or press on the wood; if you have any doubt about the fit, use a stand.',
    why: {
      'Yes — a firm grip keeps the clip from slipping': 'However firm the grip, a clip over an open finger hole keeps the player from playing the notes that need that hole open.',
      'Yes, if it is padded so it cannot scratch the wood': 'Padding does not uncover the hole. Nothing goes over an open finger hole.',
    },
  },
  {
    id: 'fl.set.3',
    page: 'setting',
    prompt: 'Before placing any mic, what do you note about a flutist?',
    options: ['Only the color of the flute, to choose the right EQ', 'The design, the jet, the hands and how the head moves', 'Nothing yet: the starting point already says where it goes'],
    correct: 'The design, the jet, the hands and how the head moves',
    explain: 'Identify the design (keyed metal, keyed wood or simple-system), then mark the embouchure, the air jet, both hands, the foot, the head’s turn and the music stand — and hear the whole part, quiet and loud.',
    why: {
      'Only the color of the flute, to choose the right EQ': 'A silver color says nothing reliable about the metal — or the sound. Listen to the player.',
      'Nothing yet: the starting point already says where it goes': 'A starting point only says where to begin. You still have to check that the jet, the hands and the head cannot reach the mic there.',
    },
  },
  {
    id: 'fl.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · A mic is aimed at one small spot on a flute. Why can the sound change color across a phrase?',
    options: ['The open hole that sounds moves with every note', 'The metal body changes temperature as it plays', 'The embouchure hole closes up on the high notes'],
    correct: 'The open hole that sounds moves with every note',
    explain: 'Each fingering opens a different first hole, so the place where much of the sound comes out moves along the flute. A narrowly aimed mic hears that movement as changes in color.',
    why: {
      'The metal body changes temperature as it plays': 'Warming up raises the flute’s pitch slightly. It does not move the place where the sound comes out.',
      'The embouchure hole closes up on the high notes': 'The embouchure hole stays open for every note — the player blows across it.',
    },
  },
  {
    id: 'fl.mic.1',
    page: 'microphone',
    prompt: 'Close to a flute, why might an omni be worth a try?',
    options: ['It rejects the room better than a cardioid does', 'It needs no phantom power, unlike a cardioid', 'It can be less sensitive to wind and pops'],
    correct: 'It can be less sensitive to wind and pops',
    explain: 'Because it is not directional, an omni has no proximity boost and tends to handle breath better up close. It does hear more room and stage — it rejects nothing.',
    why: {
      'It rejects the room better than a cardioid does': 'An omni rejects nothing: it hears more room, not less.',
      'It needs no phantom power, unlike a cardioid': 'The mics in this lesson are condensers. They need phantom power whatever their pattern.',
    },
  },
  {
    id: 'fl.mic.2',
    page: 'microphone',
    prompt: 'A flutist walks the stage. Which mounts keep the mic at the same distance from the flute as the player moves?',
    options: ['A stand mic in front, carefully aimed at the flute', 'A headset, or a clip on the foot of a keyed flute', 'A mic on the music stand, pointing at the player'],
    correct: 'A headset, or a clip on the foot of a keyed flute',
    explain: 'A headset follows the head (it favors the embouchure); a clip around the foot follows the flute (it favors the holes and keys). Neither sounds exactly like a stand mic, so test the flute’s whole range.',
    why: {
      'A stand mic in front, carefully aimed at the flute': 'A stand mic works well only in one small area, its working zone; a walking player leaves it.',
      'A mic on the music stand, pointing at the player': 'The music stand stays put while the player moves — and its flat surface reflects sound.',
    },
  },
  {
    id: 'fl.mic.3',
    page: 'microphone',
    prompt: 'Your only spare input has no phantom power. Can the wired headset run from it?',
    options: ['Yes — a headset is powered by the player’s battery pack', 'No — like the stand condenser, it needs phantom power', 'Yes, if the cable is kept short enough'],
    correct: 'No — like the stand condenser, it needs phantom power',
    explain: 'The stand condenser, the clip miniature and the headset are all condensers that need phantom power (the miniatures through their adapters). Find a powered input.',
    why: {
      'Yes — a headset is powered by the player’s battery pack': 'A battery pack powers the headset only in a wireless system. On a cable, the headset needs phantom power through its adapter.',
      'Yes, if the cable is kept short enough': 'Cable length does not power a condenser.',
    },
  },
  {
    id: 'fl.place.1',
    page: 'placement',
    prompt: 'The close starting point is aimed halfway between the lip plate and the left hand. Why not straight at the lips?',
    options: ['The lips are too quiet for a close mic to hear', 'The left hand plays the loudest notes', 'At the lips, the capsule sits in the jet'],
    correct: 'At the lips, the capsule sits in the jet',
    explain: 'A mic aimed halfway along hears the embouchure hole and the first holes together, with its capsule angled out of the breath stream. At the lips, wind and pops take over.',
    why: {
      'The lips are too quiet for a close mic to hear': 'The lips are not quiet: a mic there hears the jet as loud wind noise.',
      'The left hand plays the loudest notes': 'Neither hand plays louder notes. The mic is aimed there to stay out of the jet and to blend the embouchure with the first holes.',
    },
  },
  {
    id: 'fl.place.2',
    page: 'placement',
    prompt: 'A mic sits behind and slightly above the player’s head. Is it aimed at the flute?',
    options: ['No — it hears only the back of the head', 'Yes — past the head, at the finger holes', 'No — it points at the ceiling to hear the room'],
    correct: 'Yes — past the head, at the finger holes',
    explain: 'It points over the shoulder, past the head, at the finger holes — the jet blows away from it, so it tends to hear less breath. Check the head’s movement, and listen for spill from the players nearby.',
    why: {
      'No — it hears only the back of the head': 'Placed a little above and to the side, it has a clear line past the head to the flute.',
      'No — it points at the ceiling to hear the room': 'It is aimed at the finger holes, not the ceiling.',
    },
  },
  {
    id: 'fl.place.3',
    page: 'placement',
    prompt: 'You move the mic from 5–10 cm to about a meter in front, at head height. What tends to change?',
    options: ['Only the level drops; the tone stays just the same', 'More breath, as the mic now faces the lips', 'More of the room; key clicks and gusts fall back'],
    correct: 'More of the room; key clicks and gusts fall back',
    explain: 'Farther away, the flute blends with the room, and the mechanical sounds and breath fall back — with more spill.',
    why: {
      'Only the level drops; the tone stays just the same': 'Distance changes the balance: more room, less key noise and breath.',
      'More breath, as the mic now faces the lips': 'At a meter the jet has spread out; breath is less, not more.',
    },
  },
  {
    id: 'fl.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · What must a flute mic, its boom and its cable stay clear of?',
    options: ['The music stand and the line of sight to the conductor', 'The air jet, the head’s turn, the hands and the flute', 'The audience’s view of the flute and its keys'],
    correct: 'The air jet, the head’s turn, the hands and the flute',
    explain: 'Clearance comes first: the flute reaches out to the right and moves with the head; the hands work the keys; the jet blows out past the lips. Stop the player before you move anything near them.',
    why: {
      'The music stand and the line of sight to the conductor': 'Sight lines matter too, but safety is about what moves.',
      'The audience’s view of the flute and its keys': 'The view matters less than the player’s movement and breath.',
    },
  },
  {
    id: 'fl.ctx.1',
    page: 'context',
    prompt: 'A flutist plays a solo in a loud band, with a wedge in front. What is a good first step?',
    options: ['A farther mic, so the band blends with the flute', 'A closer mic, off the jet, aimed to reject the wedge', 'Turn the flute channel up until it is above the band'],
    correct: 'A closer mic, off the jet, aimed to reject the wedge',
    explain: 'On a loud stage, a closer mic with its rejection toward the wedge gives more flute relative to the band — or a headset or foot clip for a moving player. More gain raises the band too.',
    why: {
      'A farther mic, so the band blends with the flute': 'Farther brings in more band and monitor — the opposite of what a loud stage needs.',
      'Turn the flute channel up until it is above the band': 'More gain raises everything the mic hears and brings feedback closer.',
    },
  },
  superNull('fl.ctx.2', 'context', 'wedge'),
  {
    id: 'fl.ctx.studio',
    page: 'context',
    prompt: 'You record a flute overdub in a good, quiet room. Is a mic about a meter in front worth trying?',
    options: ['No — a meter away is too far for a flute', 'Yes — it adds room and softens the keys', 'No — a front mic hears only the foot'],
    correct: 'Yes — it adds room and softens the keys',
    explain: 'In a good room, a mic about a meter in front at head height can blend the flute with the room and soften the key clicks. Then compare it with the close and behind-the-head positions at matched level.',
    why: {
      'No — a meter away is too far for a flute': 'In a good, quiet room, a meter away is worth trying; on a loud stage it would not be.',
      'No — a front mic hears only the foot': 'From in front, at head height, the mic hears the whole flute — the embouchure, the holes and the foot.',
    },
  },
  {
    id: 'fl.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Wooden or metal: does the material tell you where to put the mic?',
    options: ['Yes — wood needs a closer, darker mic', 'No — start from the same positions and listen', 'Yes — metal needs a treble cut before testing'],
    correct: 'No — start from the same positions and listen',
    explain: 'A wooden concert flute works like a metal one: the sound leaves at the embouchure hole and the open holes. Begin with the same positions, then move the mic because of what you hear, not because of how wood or metal is supposed to sound.',
    why: {
      'Yes — wood needs a closer, darker mic': 'The material alone does not tell you how a flute will sound. Start from the same positions and listen.',
      'Yes — metal needs a treble cut before testing': 'A metal flute does not automatically need a treble cut. Test first, at matched level.',
    },
  },
  {
    id: 'fl.two.1',
    page: 'twoMic',
    prompt: 'A close flute mic and a farther one sound hollow together. Why?',
    options: ['The farther mic inverts the flute’s sound on its way there', 'The sound reaches them at different times, so frequencies cancel', 'Two mics on one flute cancel its low end between them'],
    correct: 'The sound reaches them at different times, so frequencies cancel',
    explain: 'The farther mic hears each note a little later. When the two mics are summed, some frequencies are out of step and cancel. This is called comb filtering. Move or rebalance a mic first, then check polarity at matched levels.',
    why: {
      'The farther mic inverts the flute’s sound on its way there': 'Distance delays a sound; it does not flip its polarity.',
      'Two mics on one flute cancel its low end between them': 'Cancellation depends on the delay and the levels: some frequencies dip, others add.',
    },
  },
  polarityDelay('fl.two.2'),
  matchedLevels('fl.two.3'),
  {
    id: 'fl.two.4',
    page: 'twoMic',
    prompt: 'In a chamber recording with the main pair up, how do you use a flute spot?',
    options: ['Make it the loudest channel whenever the flute leads', 'Leave the main pair out while the flute plays its solo', 'Hear the main pair first, add the spot gently, check mono'],
    correct: 'Hear the main pair first, add the spot gently, check mono',
    explain: 'The main pair carries the ensemble; a close spot can make the flute stand out unnaturally. Add it only when the balance needs it, and check the mono sum.',
    why: {
      'Make it the loudest channel whenever the flute leads': 'A loud spot makes the flute stand out unnaturally.',
      'Leave the main pair out while the flute plays its solo': 'The main pair gives the picture of the whole ensemble; the spot only supports it.',
    },
  },
  gainCheck('fl.prac.gain', W),
  {
    id: 'fl.prac.3',
    page: 'practice',
    prompt: 'What would justify adding a second flute mic?',
    options: ['More channels give the mix more choices later on', 'The flute needs more level than one mic can give it', 'The first works alone; the pair adds more, even in mono'],
    correct: 'The first works alone; the pair adds more, even in mono',
    explain: 'A second mic adds a perspective — and a delay. If the pair loses body, move or rebalance a mic and check polarity, or leave the second mic out.',
    why: {
      'More channels give the mix more choices later on': 'More channels add spill, another cable and the need to check how the mics combine. A second mic should make the sound better.',
      'The flute needs more level than one mic can give it': 'Level comes from gain and the fader, not from another mic.',
    },
  },
  {
    id: 'fl.mix.1',
    page: 'practice',
    prompt: 'A silver-colored flute: what does its color tell you about the mic choice?',
    options: ['That it is solid silver, so it will sound brighter', 'That it needs a darker mic to tame the bright metal', 'Nothing reliable — listen to the player and the flute'],
    correct: 'Nothing reliable — listen to the player and the flute',
    explain: 'A silver color can be plating, nickel-silver or solid silver, and the material alone does not tell you how the flute will sound. The player, the head joint and the room decide what the mic hears.',
    why: {
      'That it is solid silver, so it will sound brighter': 'The look does not tell you which metal it is, and the metal alone does not tell you how the flute will sound.',
      'That it needs a darker mic to tame the bright metal': 'Choose by what you hear, at matched level — not by the finish.',
    },
  },
  nullOnPaper('fl.mix.2', 'wedge'),
  removeDelay('fl.mix.3'),
];

const symptoms: Symptom[] = [
  {
    id: 'fl.sym.gusts',
    observation: 'Large gusts or popping',
    firstChecks: 'Is the capsule in the player’s air jet? Re-aim or move it out of the jet; then, if needed, a suitable windscreen.',
    options: ['Cut the low frequencies until the gusts are gone', 'Move the mic out of the jet, then add a windscreen', 'Ask the player to blow more gently'],
    correct: 'Move the mic out of the jet, then add a windscreen',
    explain: 'The jet blows out past the lips; a capsule in it hears wind. Aim and distance are the first controls; a windscreen helps after that — and listen to check that the breathy character you want is still there.',
    why: {
      'Cut the low frequencies until the gusts are gone': 'A cut deep enough to clear the gusts thins the flute. Move the capsule first.',
      'Ask the player to blow more gently': 'How the player blows is part of the music. Move the mic instead.',
    },
  },
  {
    id: 'fl.sym.noair',
    observation: 'The flute’s natural breath sound is missing',
    firstChecks: 'Did placement or processing remove the air the player wants? Compare untreated positions through the full phrase.',
    options: ['Compare mic positions with no processing', 'Add a heavy de-esser to clean the flute more', 'Move the mic to the lips to bring the air back'],
    correct: 'Compare mic positions with no processing',
    explain: 'Some breath is part of a flute’s expression. If it has vanished, compare positions without processing — a closer or angled position can bring that breath back without the jet’s gusts.',
    why: {
      'Add a heavy de-esser to clean the flute more': 'More processing removes more air. Compare mic positions with no processing first.',
      'Move the mic to the lips to bring the air back': 'At the lips the capsule is in the jet: gusts, not breath.',
    },
  },
  colourSymptom('fl.sym.colour', W),
  keyNoiseSymptom('fl.sym.keys', W),
  clipThreatSymptom('fl.sym.clip', W),
  feedbackSymptom('fl.sym.feedback', W),
];

const orderTasks: OrderTask[] = [
  {
    id: 'fl.prac.order',
    page: 'practice',
    prompt: 'Tap the steps of a one-mic flute setup in the order you would do them.',
    steps: [
      { text: 'Identify the design and ask to hear the part, low and high, soft and loud, and see how the player moves', early: 'Start with the flute and the music.' },
      { text: 'Watch the air jet, the hands, the head’s turn and the flute’s swing', early: 'Map where the air and the movement go before choosing a place.' },
      { text: 'Choose the mic and a stand (or a headset or approved clip)', early: 'Choose once you know the design and the movement.' },
      { text: 'With the player stopped, place the mic between the lip plate and the left hand, off the jet', early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on', early: 'Power comes after the mic is placed and connected — outputs muted first.' },
      { text: 'Set input gain on the quietest AND strongest passages, with headroom', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare close, behind-the-head and farther positions at matched levels', early: 'Compare only once the level is set safely.' },
      { text: 'Secure the stand and cable; recheck the head’s turn and, if a filter is on, the lowest note', early: 'Secure the stand and cable last, then watch the whole motion again.' },
    ],
    explain: 'This is a sensible order. Before you switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain with headroom for the strongest accent.',
  },
];

const setupTasks: SetupTask[] = [
  {
    id: 'fl.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · Studio, a solo flute overdub, a good quiet room. One channel, phantom power available.',
    setups: [
      { id: 'a', label: 'Small condenser 5–10 cm from the flute, between the lip plate and the left hand, off the jet', ok: true, power: 'phantom', feedback: 'A suggested starting point for detail — listen for breath and keys.' },
      { id: 'b', label: 'Small condenser behind and a little above the head, aimed at the finger holes', ok: true, power: 'phantom', feedback: 'A suggested starting point with less breath — check the head’s movement.' },
      { id: 'c', label: 'A mic straight in front of the lips, in the air jet', ok: false, power: 'phantom', feedback: 'In the jet the capsule hears wind and pops.' },
      { id: 'd', label: 'A mic aimed at the end of the foot joint only', ok: false, power: 'phantom', feedback: 'The open foot joins in only for the lowest notes; most of the sound leaves from the embouchure and the holes.' },
      { id: 'e', label: 'A darker mic because the flute is silver-colored', ok: false, power: 'phantom', feedback: 'The flute’s color does not tell you which mic to use. Choose by what you hear.' },
    ],
    reasons: [docReason('the flute between the lip plate and the left hand, or the player’s head'), clearReason('the air jet, the head’s turn, the hands and the flute'), POWER_REASON, { id: 'r.jet', label: 'The capsule stays out of the air jet', role: 'optional', feedback: 'A fair reason: in the jet the mic hears wind.' }, BRAND_REASON('flute'), LOUD_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a sensible starting point measured from the part it names, a mic out of the jet and clear of what moves, and the power the mic needs.',
  },
  {
    id: 'fl.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage: a flutist (metal concert flute) who walks and turns in a band with drums. Phantom power available.',
    setups: [
      { id: 'a', label: 'A headset the player agrees to wear, the capsule beside the lips, out of the jet', ok: true, power: 'phantom', feedback: 'A suggested starting point that follows the head — listen for breath noise and test the whole range.' },
      { id: 'b', label: 'A miniature on an approved strap around the foot, aimed back at the keys', ok: true, power: 'phantom', feedback: 'A suggested starting point that follows the flute — check the fit and the cable.' },
      { id: 'c', label: 'A stand mic a meter in front, for a natural blend', ok: false, power: 'phantom', feedback: 'On a loud stage, and with a walking player, a mic a meter away hears the band more than the flute.' },
      { id: 'd', label: 'A clip squeezed over the keys of the body', ok: false, power: 'phantom', feedback: 'Never put anything over the keys, rods or pads: a clip there stops the notes and can damage the flute.' },
      { id: 'e', label: 'An omni close in front of the lips, turned up', ok: false, power: 'phantom', feedback: 'In the jet it hears wind; an omni rejects almost nothing, so turning it up brings in stage sound and feedback.' },
    ],
    reasons: [docReason('the embouchure or the foot’s keys'), clearReason('the air jet, the keys and the player’s hands'), POWER_REASON, { id: 'r.move', label: 'A mic that moves with the player stays at the same distance', role: 'optional', feedback: 'A fair reason to use a headset or a clip in a live show.' }, BRAND_REASON('flute'), { id: 'r.loudest', label: 'Turn it up until the flute is louder than the drums', role: 'wrong', feedback: 'More gain also turns up the stage sound in that mic, and brings feedback closer.' }],
    explain: 'Two setups pass. What counts is the reasoning: a mount that moves with the player, out of the jet, clear of the keys, the power the mic needs — and the whole register tested.',
  },
];

const predictions: WindLesson['predictions'] = {
  sound: { prompt: 'Before you step through: where does a flute’s sound leave?', options: ['Only the foot', 'The embouchure hole and the open holes', 'Only the lip plate'], after: 'Now go EVENT by EVENT (or PLAY ONCE), then try the notes on the next step.' },
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from the close position to behind the player’s head. What changes?', options: ['Less breath', 'More breath', 'It depends on the player'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The wedge is on the floor in front. Where does a supercardioid aimed back at the flute reject sound best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn or tilt the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'q.1',
    covers: 'instrument',
    prompt: 'A wooden flute with six open finger holes and no keywork is…',
    options: ['A wooden concert flute with its keys taken off', 'A piccolo, the flute’s smaller relative', 'A simple-system flute — a different design'],
    correct: 'A simple-system flute — a different design',
    explain: 'A simple-system flute has open finger holes and few or no keys — not a keyed concert flute in wood. Identify the design first: the mic and any clip must work around its open holes and the player’s hands.',
    why: {
      'A wooden concert flute with its keys taken off': 'A wooden concert flute keeps the full modern keywork; this is a different design.',
      'A piccolo, the flute’s smaller relative': 'A piccolo is about half a flute’s length, usually keyed.',
    },
  },
  {
    id: 'q.2',
    covers: 'instrument',
    prompt: 'What makes a flute’s sound start?',
    options: ['A cane reed vibrating against the lip plate', 'The player’s lips buzzing into a cup mouthpiece', 'An air jet across the embouchure hole’s edge'],
    correct: 'An air jet across the embouchure hole’s edge',
    explain: 'The flutist blows a jet across the embouchure hole; it strikes the far edge and flips in and out, driving the air column. No reed is involved.',
    why: {
      'A cane reed vibrating against the lip plate': 'The flute has no reed: the jet and the edge do the work.',
      'The player’s lips buzzing into a cup mouthpiece': 'That is how a brass instrument starts its sound.',
    },
  },
  {
    id: 'q.3',
    covers: 'sound',
    prompt: 'Where does a flute’s sound leave?',
    options: ['From the open foot only', 'From the embouchure hole and the open holes', 'From the lip plate only, where the player blows'],
    correct: 'From the embouchure hole and the open holes',
    explain: 'The embouchure hole radiates for every note; the first open holes let the rest out, and the open foot joins in for the lowest notes.',
    why: {
      'From the open foot only': 'The foot is the main outlet only when every hole is closed.',
      'From the lip plate only, where the player blows': 'The open holes along the body radiate too.',
    },
  },
  {
    id: 'q.4',
    covers: 'sound',
    prompt: 'Why keep a close flute mic out of the air jet?',
    options: ['Its turbulence sounds like wind and pops', 'The jet cools the capsule and detunes it', 'The jet blocks the sound from the holes'],
    correct: 'Its turbulence sounds like wind and pops',
    explain: 'The jet blows out past the lips; a capsule in it hears rumble and pops. Angle and distance are the first things to change.',
    why: {
      'The jet cools the capsule and detunes it': 'A mic is not tuned; the problem is the moving air it hears.',
      'The jet blocks the sound from the holes': 'Air does not block sound; it adds noise at the capsule.',
    },
  },
  {
    id: 'q.5',
    covers: 'setting',
    critical: true,
    prompt: 'What must a stand mic and its boom stay clear of around a flutist?',
    options: ['The head, the jet, the hands, the flute’s reach', 'The music stand, so the music can be read', 'The audience’s view of the whole flute'],
    correct: 'The head, the jet, the hands, the flute’s reach',
    explain: 'Clearance comes first: the flute reaches out to the right and moves with the head; a boom where a turning head or the flute can strike it is in the wrong place.',
    why: {
      'The music stand, so the music can be read': 'Sight lines matter, but safety is about what moves.',
      'The audience’s view of the whole flute': 'The view matters less than the player’s movement.',
    },
  },
  hearingDiag('q.6', W),
];

const floorY = LAYOUTS.metal.body.floorY;
const wedges: Wedge[] = [
  { id: 'wedge', label: 'the player’s floor wedge, in front, facing back at them', short: 'WEDGE', p: { x: -250, y: floorY, z: 1450 }, lift: 150, faces: { x: 0.15, y: 0, z: -1 }, note: 'On the floor in front, facing back at the player: below and behind a mic aimed back at the flute — tilting the mic matters as much as turning it.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
  { id: 'side', label: 'another player’s wedge, off to the flutist’s right', short: 'SIDE WEDGE', p: { x: -1500, y: floorY, z: 900 }, lift: 150, faces: { x: 0.8, y: 0, z: -0.6 }, note: 'Off to one side, facing another player: well off the mic’s axis.', prov: { kind: 'illustrative', reason: 'a typical stage layout; no source gives the position' } },
];

const copy: Partial<LessonCopy> = {
  variantKey: 'DESIGN',
  variantShort: { metal: 'metal concert flute', wooden: 'wooden concert flute', simple: 'simple-system wooden flute' },
  sceneSubject: { metal: 'a metal concert flute held by a standing player', wooden: 'a wooden concert flute held by a standing player', simple: 'a simple-system wooden flute held by a standing player' },
  viewTag: { side: 'FRONT · FROM THE AUDIENCE', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'to player’s left', minus: 'to player’s right', label: 'ACROSS', blurb: 'Toward the player’s left or right — the flute reaches out to the right.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The flute sits at the lips, about head height.' },
    z: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: 'Toward the audience or toward the player.' },
  },
  instrument: {
    figureBadge: 'A flute from above, keys toward you · every part named',
    figureLabel: 'A flute seen from above.',
    partsBadge: 'A flutist seen from the audience · tap a part to name it',
    partsLooking: { side: 'Front view · from the audience', top: 'Top view · from above' },
    partsIdle: 'The air jet starts the sound at the embouchure hole; the air column rings; the embouchure hole and the open holes let it out — the next step shows how. Switch DESIGN to compare a metal flute, a wooden keyed flute and a simple-system flute.',
    variantNotes: {
      wooden: 'WOODEN, KEYED: the same keywork and tone holes in dark wood. Begin with the same positions — and ask the player and the maker before attaching anything to the wood.',
      simple: 'SIMPLE-SYSTEM: open finger holes and a conical wooden body — the fingers are the keys. Nothing may cover a hole, so never put a clip on this design. Use a stand.',
    },
  },
  placement: {
    workedZone: { metal: 'fl.close', wooden: 'fl.close', simple: 'fl.close' },
    workedLine: 'This starting point also reads how far the mic is from {line}.',
    workedAim: 'Aim it halfway between the lip plate and the left hand, with the capsule angled out of the air jet. The lab accepts your aim while the mic points within about {tol}° of that spot.',
    workedClear: 'Keep the mic clear of every part: the air jet, the head’s turn, both hands and the flute’s reach to the right. Clearance comes first, before any suggested distance, and the player stops before a real mic moves.',
    blocked: {},
    reveal: 'A mic behind the head tends to pick up less breath, because the jet blows the other way. A mic close in front picks up more detail and more air. Players vary, so “it depends on the player” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      sdcCard: 'Ideas to try: begin close, between the lip plate and the left hand, angled off the jet; then behind and above the head, or a meter in front in a good room — one change at a time, low and high passages each time.',
      wwMini: 'Ideas to try with a miniature: on a keyed flute only, keep its strap around the foot end; change only the capsule’s angle along the keys.',
      wwHeadset: 'Ideas to try with a headset: keep the capsule beside the lips, out of the jet; change only its angle toward the embouchure.',
    },
    note: 'Clearance comes first: stop the player before moving a real mic. A mic, boom or cable anywhere the flute, the hands or a turning head can reach — or in the air jet — is in the wrong place, whatever the distance readout says.',
    availableLead: 'Starting points for this mic',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the part it names — the flute between the lip plate and the left hand, the player’s head, the middle of the flute, the foot’s keys, the embouchure hole. They are starting points, not rules — move from there and listen.',
      separate: 'Distance, height and angle are separate variables: change one at a time, and play low, high, soft, strong, tongued and legato phrases each time — one held note is not a test. Distances are measured to the mic’s FRONT and rounded to ≈ 5 mm.',
      clearance: 'Clearance comes first. Stop the player before moving a mic; keep the mic, stand and cable clear of the flute’s reach, the hands, the head’s turn and the air jet. The lab stops the mic and names what it would touch.',
      tendencies: 'A close mic tends to pick up detail, air and keys; a mic behind the head, less breath; a mic a meter in front, more room and fewer clicks. A headset favors the embouchure, and a foot clip favors the holes and keys. These are tendencies, and flutes and players vary.',
    },
  },
  context: {
    variant: 'metal',
    zone: 'fl.close',
    typeId: 'sdcCard',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
    ],
    micNoun: 'A small condenser',
    shield: ['ww.body', 'ww.body.1', 'ww.body.2', 'ww.body.3', 'ww.body.4', 'ww.headjoint'],
    azMax: 60,
    elMax: 70,
    aimBlurb: 'Turn the mic’s front up to 60° either way — the flute stays in front of the mic, a little off its axis.',
    plan: { u0: -1900, u1: 900, v0: -600, v1: 1750 },
    side: { u0: -1900, u1: 900, v0: -500, v1: 1700 },
    target: 'wedge',
    frontIds: [],
    targetWord: 'wedge',
    looking: 'Top view · mic close above the flute',
    prompt: 'The player’s wedge stays where they need it. Turn the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still points at the flute.',
    activityDone: 'done — your aim or pattern put the wedge in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic is close above the flute and aimed down at it, its rear points up and away — the wedge down on the floor in front is off that line, so turning and tilting the mic both matter.',
    shieldNote: 'The player and the flute can reflect stage sound into a mic aimed at them — the free-field (open-space) pattern drawn here cannot show that. Listen with the monitors on.',
    studioId: 'fl.ctx.studio',
    studioPrompt: 'A studio session, a solo flute, a good room: what is the mic’s job?',
    studioNote: 'In the studio, you can try the mic close, behind the head or a meter in front, stopping the player before each move. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules.',
      points: [
        { title: 'PERSPECTIVE', text: 'Studio: a solo may want the sound of the room, quieter key clicks and just the amount of breath you choose. Live: a flute among drums needs a closer, separated sound.' },
        { title: 'SPILL AND FEEDBACK', text: 'Studio: the room and the neighboring instruments. Live: monitors, the PA and the band. Moving closer, with the right pattern and aim, helps. A windscreen does not cut spill: it helps with breath, once the capsule is off the jet.' },
        { title: 'MOVEMENT', text: 'Flutists turn their heads and move with the music. A stand mic works well only in one small area, its working zone; a headset follows the head, and a foot clip follows the flute.' },
        { title: 'IN A SECTION', text: 'With a main pair up, a flute mic is a spot: bring it up only when the balance needs it, and check it in mono.' },
      ],
      body: 'With a wedge in front of the player, you can aim the pattern’s rejection at the wedge by tilting the mic as well as turning it. Some stage sound in a flute mic is normal; the question is how much the music can take.',
      warn: 'No mic position alone prevents feedback: the pattern, the other open mics, the monitors, the system level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'metal',
    A: { typeId: 'sdcCard', pattern: 'cardioid', zone: 'fl.close' },
    B: { typeId: 'sdcCard', pattern: 'omni', zone: 'fl.front' },
    learn: [
      'Add a second mic — a room mic, or the main pair the flute plays into — only when you have a reason for it. You do not need two mics just for stereo: one flute is a small source, and with two close mics it can seem to shift left and right as the player turns.',
      'When you add a second mic, hear each mic alone, then the pair in MONO at the intended levels. Move or rebalance a mic first; check both polarity states at matched levels only after that.',
    ],
    warn: 'This simplified graph treats the flute as one point and both mics as hearing the same sound. Real mics at different distances hear different mixes of embouchure, holes and room, so read the notch POSITIONS and treat their depths as a rough guide. Judge by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'fl.prac.gain',
    second: 'fl.prac.3',
    mixed: ['fl.mix.1', 'fl.mix.2', 'fl.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: what a flute’s color tells you, a pattern’s null, and polarity versus delay.',
  },
  terms: {
    instrument: 'the flute',
    aimRef: 'its reference',
    startIntro: 'This lesson is about putting a microphone on a transverse flute — metal or wooden. First the flute itself: which design it is, how the air jet and the air column make its sound, where the sound and the air leave, and where the player stands. Then the microphones, a worked example, and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.',
    startNew: 'Good — NEXT takes you through the flute first. You can change this choice here at any time.',
    refTitle: 'MEASURED FROM',
    otherRef: 'The same number measured from another part — the lips, the foot, the player’s head — would put the mic somewhere else.',
    noAim: 'This starting point gives no aim, so the mic simply faces the flute. Distance, height and angle are still separate things to try.',
    clipMount: 'Mount: on a keyed flute, a strap made for it around the foot end; or a headset the player wears — with their agreement',
    standMount: 'Mount: a stand placed clear of the flute’s reach, the hands, a turning head and the air jet',
    inPath: 'flute in path',
    facing: 'facing the flute',
    observation: 'Use this sheet with a real flute. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};

export const A06_LESSON: WindLesson = {
  id: 'A06',
  labId: 'winds',
  title: 'Flute',
  subtitle: 'Metal or wooden — identify the design, then close, behind the head, in front, or a headset',
  noun: { one: 'flute', many: 'flutes' },
  model: FLUTE_MODEL,
  micTypeIds: ['sdcCard', 'wwMini', 'wwHeadset'],
  zones: FLUTE_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks,
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A transverse flute: a tube open at both ends, held out to the player’s right. The player blows an air jet across the embouchure hole; there is no reed. Identify the design first: a keyed concert flute — metal, or the same design in wood — or a simple-system wooden flute with open finger holes.', src: 'Y-FL-MECH2' },
    { title: 'WHERE YOU MEET IT', text: 'Orchestras and wind bands, chamber music, jazz, folk and traditional music (often the simple-system flute), studio sessions and stages. This lesson covers one flute: a studio solo, a moving player on a loud stage, and a spot mic (one that supports the main mics) in a group.', src: 'LESSON' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'It sings melodies and fast runs with a breathy, airy character the player shapes. Ask what the music needs: an intimate, airy close sound, a natural room sound, or a separated line over a band.', src: 'LESSON' },
    { title: 'ITS SIZE', text: 'A concert flute is about 66 cm long and about 19 mm across; its lowest note is about 262 Hz (C4), or about 247 Hz (B3) with a B foot. The simple-system flute drawn here is about 60 cm. This lab draws a standing player, the flute at the lips.', src: 'PL-2010' },
  ],
  sound: {
    stages: [
      { title: 'The air jet', text: 'The player blows a thin jet of air from the lips across the embouchure hole, aimed at its far edge.' },
      { title: 'The jet flips at the edge', text: 'The jet strikes the edge and flips in and out of the hole, again and again — pushed in time by the air column inside.' },
      { title: 'The air column rings', text: 'The air inside rings as a standing wave between the embouchure hole and the first open hole — both open, so the pressure stays steady at both ends.' },
      { title: 'Sound and air leave', text: 'Sound leaves from the embouchure hole for every note and from the first open hole; the open foot joins in for the lowest notes. The jet’s air blows out past the lips, and a mic in its way hears breath and wind.' },
    ],
    attack: 'The start of a note: the tongue releasing the jet and a brief rush of air — strongest at the lips and the embouchure. A mic close to the lips hears more of it, and of the breath.',
    body: 'The sustained tone: the air column rings, and the sound leaves from the embouchure hole and the open holes in a pattern that changes with every note. A little distance tends to blend the sound from those places with the room. These are tendencies, and flutes vary.',
    head: { diameterMm: 0, rods: 0, label: 'the air column', strikeSrc: 'UNSW-FLUTE' },
  },
  setting: {
    items: [
      { id: 'self', label: 'the flute and its player', short: 'FLUTE', note: 'Held out to the player’s right, the lip plate under the lower lip, the head turned a little. Ringed in amber: the instrument you mic in this lesson.', prov: { kind: 'illustrative', reason: 'flute/GEOMETRY_PROPOSAL.md frame F (drawing default)' }, tag: 'THE INSTRUMENT', scene: 'all' },
      { id: 'jet', label: 'the air jet', short: 'AIR JET', note: 'The breath blows out across the embouchure hole and on past the lips. A capsule in it hears wind and pops.', prov: { kind: 'illustrative', reason: 'env.fl.jet: 150 mm, 15° (drawing default)' }, tag: 'KEEP THE MIC OUT', scene: 'kit', planIds: ['self'] },
      { id: 'reach', label: 'the flute’s reach, the hands and the head', short: 'REACH · HANDS', note: 'The flute reaches out to the right and moves with the head; the hands work the keys. No stand, boom or cable where they can strike it.', prov: { kind: 'illustrative', reason: 'the proposal’s envelopes' }, tag: 'KEEP CLEAR', scene: 'kit', planIds: ['self'] },
      { id: 'stand', label: 'the music stand', short: 'MUSIC STAND', note: 'In front, shared with the second flute. The player must see the music and the conductor.', prov: { kind: 'illustrative', reason: 'a typical layout' }, tag: 'SIGHT LINE', scene: 'kit', planIds: ['stand.fl'] },
      { id: 'fl2', label: 'the second flute and the piccolo', short: 'FLUTE 2 · PICCOLO', note: 'Beside the flute in the front row; their foot ends point the same way. A flute mic hears them too.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL · SECTION', scene: 'kit', planIds: ['fl2', 'picc'] },
      { id: 'behind', label: 'the clarinets behind', short: 'CLARINETS', note: 'Right behind the flutes — close to a mic behind the flutist’s head.', prov: { kind: 'illustrative', reason: 'a typical seating' }, tag: 'SPILL', scene: 'kit', planIds: ['cl1', 'cl2', 'bcl'] },
      { id: 'wedge', label: 'the player’s wedge (monitor)', short: 'WEDGE', note: 'On a stage, a floor monitor in front, facing back at the player — loud, and close to a flute mic.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'another player’s wedge', short: 'SIDE WEDGE', note: 'Off to one side, facing another player.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE · PA', note: 'Live, the audience already hears the acoustic flute; the PA adds what the room needs.', prov: { kind: 'illustrative', reason: 'direction only' }, tag: 'FRONT SIDE', scene: 'stage', planIds: ['audience', 'pa'] },
      { id: 'main', label: 'a main pair for the ensemble', short: 'MAIN PAIR', note: 'In a recording of a group, a main pair hears the whole ensemble; a flute mic is a spot that supports it.', prov: { kind: 'illustrative', reason: 'a generic main pair' }, tag: 'MAIN PAIR', scene: 'studio' },
      { id: 'room', label: 'the room', short: 'THE ROOM', note: 'No wedges on the floor; in a good room, a mic a meter from the flute can work well.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: monitors on the floor feed the players, the PA faces the audience, and a band can be loud. A closer mic off the jet, with its rejection aimed at the monitors — or a headset or foot clip for a moving player — helps reduce stage spill and feedback.',
    studio: 'STUDIO: no wedges, a room that may sound good, and time to try many placements. Stop the player before each move. Close, behind the head and a meter in front are all fair comparisons; in an ensemble, a main pair may carry the flute already.',
  },
  diagnostic,
  practice: {
    task: 'Choose a one-mic flute setup for a studio solo and for a moving player on a loud stage, describe an alternative position, and explain what would justify a second mic. With a real flute and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'room', label: 'Room or stage', kind: 'text' },
      { id: 'design', label: 'Flute', kind: 'choice', choices: ['metal concert flute', 'wooden concert flute', 'simple-system wooden flute'] },
      { id: 'mic', label: 'Mic type', kind: 'choice', choices: ['small condenser, cardioid', 'small condenser, omni', 'headset', 'miniature on a foot clip', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'distance', label: 'Distance, from the flute (or which part)', kind: 'text' },
      { id: 'notes', label: 'What you heard: breath, keys, low and high notes, room', kind: 'text' },
    ],
  },
  unknowns: [
    { text: 'The player’s height above the floor and the flute’s hold (10° forward, 8° down at the foot) — drawing defaults — so no HEIGHT readout is shown.', dims: ['yFloor'] },
    { text: 'The simple-system flute’s 600 mm length, its bore and its holes are drawing defaults (one maker’s design); the concert flute’s joint split, key layout and hand positions are drawing defaults; the tone holes sit where the semitone rule puts them (a simplified picture).', dims: [] },
    { text: 'The air jet (150 mm, 15°), the hands, arms and head — illustrative; a 20 mm margin around the flute for its movement.', dims: [] },
    { text: '“A few inches” behind the head drawn 8–22 cm; the clip’s 3–11 cm, the headset’s 4–9 cm and the miniatures’ sizes and reaches — drawing defaults to check on the real instrument.', dims: [] },
    { text: 'Where each mic’s distances are measured from, and its acoustic center — the lab measures to the mic’s front and rounds to ≈ 5 mm.', dims: [] },
  ],
  live: { wedges },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every flute, player and room is different, and the material alone is not a sound recipe: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: one player in a typical hold, tone holes placed by the semitone rule (each hole one semitone above the last), the air column as an ideal pipe, the air jet as a cone, mic patterns and the two-mic comb filter as textbook shapes. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped, and only with their agreement.',
  copy,
  wind: windExtra(SPEC, {
    soundSubject: 'A flute stood on end, keys toward you, its air column drawn open',
    breath: 'The air jet blows out across the embouchure hole and on past the lips: a capsule in its path hears wind and pops. Some breath is part of a flute’s voice — choose how much with angle and distance.',
    keys: 'Key clicks and pads: loud within a few centimeters of the body; a mic a meter away, or behind the head, hears them less.',
    directivity: 'Measured around a player in an anechoic (echoless) room: the strongest sound goes to the front and downward, and to the player’s right — and different notes radiate in noticeably different directions.',
    noteDefault: 9,
  }),
};
