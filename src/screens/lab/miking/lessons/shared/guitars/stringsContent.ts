/**
 * The plucked-string lessons' SHARED checks and words — the items whose
 * reasoning is the same on every instrument of the family (hearing, power,
 * patterns, polarity versus delay, gain, a second channel, feedback, a clip
 * that marks a finish), written once with the instrument's own noun. Each
 * lesson adds its own instrument-specific items. Same item-writing rules as
 * the drum lessons (test/mikingLab4Guitars.test.ts): options of about the
 * same length, real misconceptions, a why for every wrong option, no brand.
 */
import type { DiagnosticItem, InstrumentModel, MikingScenario, OrderTask, Provenance, SetupReason, Symptom, VariantId, Wedge } from '../../../engine/model/types.ts';
import { micRatingCheck } from '../../../engine/model/sharedItems.ts';
import type { GuitarScene } from './guitarModel.ts';
export type Noun = { one: string; the: string; player: string };

export const HEARING_EXPLAIN = 'Max SPL says when the MIC distorts. Hearing risk depends on the level where a person is and for how long: NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.';

export function hearingCheck(p: string, n: Noun): MikingScenario {
  return micRatingCheck({ id: `${p}.set.1`, page: 'setting', mic: `${n.one} mic`, loudest: `the loudest ${n.one} playing` });
}

export function hearingDiag(n: Noun): DiagnosticItem {
  return {
    id: 'q.6',
    covers: 'setting',
    critical: true,
    prompt: `Your ${n.one} mic is rated to a very high maximum SPL. What does that tell you about a long, loud soundcheck?`,
    options: ['It is safe for as long as the stage stays below the mic’s rated level', 'Nothing — that is the mic’s distortion limit, not a hearing limit', `It is safe as long as the mic is nearer the ${n.one} than you are`],
    correct: 'Nothing — that is the mic’s distortion limit, not a hearing limit',
    explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where the person listens.',
    why: {
      'It is safe for as long as the stage stays below the mic’s rated level': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      [`It is safe as long as the mic is nearer the ${n.one} than you are`]: 'Where the mic sits says nothing about your ears. Measure where the person listens, and keep levels and time down.',
    },
  };
}

/** The microphone page's generic checks: power, a clip's job, proximity. */
export function micChecks(p: string, n: Noun): MikingScenario[] {
  return [
    {
      id: `${p}.mic.2`,
      page: 'microphone',
      prompt: `What is a clip-on mini mic’s main advantage on a ${n.one}?`,
      options: ['Its distance stays the same if the player moves', 'It rejects the stage, so feedback stops mattering', 'It needs no phantom power, so a spare input will do'],
      correct: 'Its distance stays the same if the player moves',
      explain: `Mounted on the ${n.one}, the capsule moves with it, so a moving player does not change the distance. It still hears mostly the part of the instrument closest to it, and it still needs power.`,
      why: {
        'It rejects the stage, so feedback stops mattering': 'A clip is a mount, not a pattern. Feedback still depends on levels, monitors and aim.',
        'It needs no phantom power, so a spare input will do': 'This miniature condenser needs phantom power through its adapter.',
      },
    },
    {
      id: `${p}.mic.3`,
      page: 'microphone',
      prompt: 'The only spare input has no phantom power. Which of this module’s mics can you use?',
      options: ['The small condenser, if its cable run is short', 'The instrument dynamic: it needs no power', 'The clip-on mini, because it is so small'],
      correct: 'The instrument dynamic: it needs no power',
      explain: 'Dynamic mics need no power. The small condenser and the clip-on mini are condensers: they need phantom power, whatever their size or cable.',
      why: {
        'The small condenser, if its cable run is short': 'Cable length does not power a condenser. Only the dynamic works without phantom.',
        'The clip-on mini, because it is so small': 'Size does not change what it needs: this miniature condenser needs phantom too.',
      },
    },
    {
      id: `${p}.mic.4`,
      page: 'microphone',
      prompt: `What tends to happen with a directional mic brought very close to the ${n.one}?`,
      options: ['It adds bass — the proximity effect', 'It loses its bass, because it is so close up', 'It turns into an omni and hears all the way around'],
      correct: 'It adds bass — the proximity effect',
      explain: 'Very close, a directional mic’s low end rises — the proximity effect. Listen to a low passage before you turn on a low-cut filter.',
      why: {
        'It loses its bass, because it is so close up': 'The reverse: close in, a directional mic tends to gain bass.',
        'It turns into an omni and hears all the way around': 'Its pattern stays directional; up close, it is the low end that changes.',
      },
    },
  ];
}

/** The context page's generic checks: the wedge in the rejection, the supercardioid's null. */
export function contextChecks(p: string, n: Noun): MikingScenario[] {
  return [
    {
      id: `${p}.ctx.1`,
      page: 'context',
      prompt: `The floor wedge in front of the player is loud in the ${n.one} mic. What is a good first move to try?`,
      options: [`Turn the ${n.one} channel up so it covers the sound of the wedge`, `Move the mic a long way back from the ${n.one}`, 'Turn the mic so its rejection faces the wedge'],
      correct: 'Turn the mic so its rejection faces the wedge',
      explain: `Find where the mic’s pattern rejects the most, and aim that part at the wedge while the mic still faces the ${n.one} and stays clear of the hands. Then judge how much of the wedge the mic still hears.`,
      why: {
        [`Turn the ${n.one} channel up so it covers the sound of the wedge`]: 'More gain raises the wedge in that channel too — and brings feedback closer.',
        [`Move the mic a long way back from the ${n.one}`]: `With the mic farther away, the wedge gets louder compared with the ${n.one}. Turn the mic or move it closer instead.`,
      },
    },
    {
      id: `${p}.ctx.2`,
      page: 'context',
      prompt: `With a supercardioid on the ${n.one}, where should the wedge sit for the most rejection?`,
      options: ['Directly behind the mic, right on its rear axis', 'Beside the mic, at 90° to its front', 'Toward the rear, off to one side of the axis'],
      correct: 'Toward the rear, off to one side of the axis',
      explain: 'A supercardioid’s deepest rejection is off the rear axis (near 125°); straight behind the mic, a small rear lobe still picks up some sound. Check your mic’s actual pattern before you aim it.',
      why: {
        'Directly behind the mic, right on its rear axis': 'A cardioid rejects most straight behind; a supercardioid has a small rear lobe there.',
        'Beside the mic, at 90° to its front': 'At 90° the mic still picks up a fair amount. The rejection deepens toward the rear, off the axis.',
      },
    },
  ];
}

/** The two-mic page: timing, polarity, matched levels, a second mic's purpose. */
export function twoMicChecks(p: string, n: Noun): MikingScenario[] {
  return [
    {
      id: `${p}.two.1`,
      page: 'twoMic',
      prompt: `Two mics on one ${n.one} sound hollow together in mono. Why?`,
      options: [`The sound arrives at different times, so some frequencies cancel`, 'One of the two mics must be faulty, so it should be swapped for another', `Two mics on one ${n.one} cancel each other out completely`],
      correct: `The sound arrives at different times, so some frequencies cancel`,
      explain: `Each mic hears the ${n.one} from its own distance. When the two signals are added together, the time difference makes a comb: some frequencies get louder and some cancel, so the pair sounds hollow. Move or rebalance a mic, then listen again.`,
      why: {
        'One of the two mics must be faulty, so it should be swapped for another': 'Two good mics at different distances do this. It is timing, not a fault.',
        [`Two mics on one ${n.one} cancel each other out completely`]: 'They cancel only at some frequencies (the comb’s notches), not completely.',
      },
    },
    {
      id: `${p}.two.2`,
      page: 'twoMic',
      prompt: 'You flip mic B’s polarity. What happens to the arrival-time difference?',
      options: ['Nothing: polarity flips the sign; the delay stays the same', 'It drops to zero, so the two arrivals now line up perfectly', 'The delay is cut in half: the flipped copy cancels half of it'],
      correct: 'Nothing: polarity flips the sign; the delay stays the same',
      explain: 'Polarity reverses the signal’s sign; it does not remove a delay caused by sound reaching the mics at different times. The notches and peaks swap places, but Δt stays the same.',
      why: {
        'It drops to zero, so the two arrivals now line up perfectly': 'Flipping polarity changes the sign, not when the sound arrives — the mics are still where they were.',
        'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic changes when the sound arrives.',
      },
    },
    {
      id: `${p}.two.3`,
      page: 'twoMic',
      prompt: 'With mic B inverted, the pair sounds fuller and reads 2 dB louder. What do you conclude?',
      options: ['Nothing yet: match the levels, then compare both states in mono', 'Inverted is the right setting for a pair like this one, so keep it', 'Normal polarity was wrong, because it was the quieter one'],
      correct: 'Nothing yet: match the levels, then compare both states in mono',
      explain: `The louder polarity state usually sounds “better” at first. Match the levels, compare both states in mono with the song, and choose the one that keeps the ${n.one}’s body — the answer depends on where the mics are.`,
      why: {
        'Inverted is the right setting for a pair like this one, so keep it': 'No setting is right for every pair: it depends on the mic positions. Check it by ear.',
        'Normal polarity was wrong, because it was the quieter one': 'Quieter is not wrong. Match levels, then judge.',
      },
    },
    {
      id: `${p}.two.4`,
      page: 'twoMic',
      prompt: `When is a second ${n.one} mic worth adding?`,
      options: ['When it adds a tone or width you want and holds up in mono', 'Whenever the arrangement leaves a spare input on the mixer', 'When the first mic cannot give enough level on its own'],
      correct: 'When it adds a tone or width you want and holds up in mono',
      explain: 'A good mono mic is often enough. Add a second only when it has a clear purpose, and only if the pair still works in mono, with the player moving naturally.',
      why: {
        'Whenever the arrangement leaves a spare input on the mixer': 'A spare input is not a reason. A second mic adds spill and one more mono check.',
        'When the first mic cannot give enough level on its own': 'Level comes from gain and the fader, not from another mic.',
      },
    },
  ];
}

/** Practice: gain, the second channel, and three mixed cards. */
export function practiceChecks(p: string, n: Noun, refExample: { quote: string; right: string; wrong1: string; wrong2: string; explain: string }): MikingScenario[] {
  return [
    {
      id: `${p}.prac.gain`,
      page: 'practice',
      prompt: `The quiet passages sit well below the overload light, but the player’s strongest notes light it. What do you do?`,
      options: ['Pull the channel fader well down until the hard notes sound clean again', 'Ask the player to play much more softly once the show has started', 'Lower the input gain, or use a pad the manual allows, and re-check'],
      correct: 'Lower the input gain, or use a pad the manual allows, and re-check',
      explain: 'Set input gain for the loudest passage the player intends, with headroom, and check that soft notes still sit above the noise. A lowered fader does not undo clipping at the input.',
      why: {
        'Pull the channel fader well down until the hard notes sound clean again': 'The overload happens at the input, before the fader. A lower fader only makes the clipped sound quieter.',
        'Ask the player to play much more softly once the show has started': 'Set the gain to fit the loudest playing they intend; do not ask them to play softer to fit the gain.',
      },
    },
    {
      id: `${p}.prac.3`,
      page: 'practice',
      prompt: `What would justify adding a second ${n.one} channel?`,
      options: ['One mic works alone; a second adds a tone you need, even in mono', 'Two channels give the mix engineer more options to work with later', `The ${n.one} needs more level in the final mix than a single mic can give`],
      correct: 'One mic works alone; a second adds a tone you need, even in mono',
      explain: 'Start with one mic position that works on its own. A second channel — another spot mic, a room mic, or a pickup — is worth adding when you can say what it adds and the sum still works in mono.',
      why: {
        'Two channels give the mix engineer more options to work with later': 'More channels also add spill, another cable and the need to check how the mics combine. A second mic should make the sound better.',
        [`The ${n.one} needs more level in the final mix than a single mic can give`]: 'Level comes from gain and the fader, not from another mic.',
      },
    },
    {
      id: `${p}.mix.1`,
      page: 'practice',
      prompt: `A starting point says “${refExample.quote}”. Where do you measure from?`,
      options: [refExample.right, refExample.wrong1, refExample.wrong2],
      correct: refExample.right,
      explain: refExample.explain,
      why: {
        [refExample.wrong1]: 'That is a different point. The same number measured from there puts the mic somewhere else.',
        [refExample.wrong2]: 'Distances are read from the front of the instrument, at the part the starting point names.',
      },
    },
    {
      id: `${p}.mix.2`,
      page: 'practice',
      prompt: 'The wedge sits about 125° off a supercardioid’s front axis. What can you expect?',
      options: ['Strong rejection on paper; in reality far less, often least in the lows', 'Silence from the wedge, because it sits right in the null', 'More wedge than from straight behind, where the rejection is strongest'],
      correct: 'Strong rejection on paper; in reality far less, often least in the lows',
      explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
      why: {
        'Silence from the wedge, because it sits right in the null': 'A null is infinitely deep only on paper. Real mics reject far less.',
        'More wedge than from straight behind, where the rejection is strongest': 'Straight behind, a supercardioid has a small rear lobe; its deepest rejection is off the rear axis.',
      },
    },
    {
      id: `${p}.mix.3`,
      page: 'practice',
      prompt: `Two ${n.one} mics sound thin together. Which change reduces the arrival-time difference itself?`,
      options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the two mics', 'Turning the quieter of the two mics up until both match'],
      correct: 'Moving a mic so the two paths are closer to equal',
      explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth; neither removes the delay.',
      why: {
        'Flipping the polarity switch on one of the two mics': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
        'Turning the quieter of the two mics up until both match': 'Level changes the depth of the notches, not where they are or the delay behind them.',
      },
    },
  ];
}

/** Symptoms every string lesson shares: hollow in mono, feedback, a clip. */
export function sharedSymptoms(p: string, n: Noun): Symptom[] {
  return [
    {
      id: `${p}.sym.hollow`,
      observation: 'Two mics, or a mic and the pickup, sound hollow in mono',
      firstChecks: 'Are the paths interacting? Solo each, sum in mono, move or rebalance, then test polarity or delay.',
      options: ['Solo each, sum in mono, then move or rebalance a mic', 'Flip a polarity switch and leave it there for the show', 'Pan the two paths hard apart so that they do not mix'],
      correct: 'Solo each, sum in mono, then move or rebalance a mic',
      explain: 'The comb comes from the timing between the paths. Moving a mic fixes the cause; a polarity switch is only a test. A pickup has its own timing and response, too.',
      why: {
        'Flip a polarity switch and leave it there for the show': 'Polarity swaps the notches and peaks; it does not remove the delay. Check by ear.',
        'Pan the two paths hard apart so that they do not mix': 'They still mix in mono and in the room. Fix the timing.',
      },
    },
    {
      id: `${p}.sym.fb`,
      observation: 'Live feedback',
      firstChecks: 'Is a loudspeaker reaching the mic or the instrument? Lower the level, change position and aim, close unused mics, or carry more on the pickup.',
      options: ['Lower the level, then move or aim the mic, or use more of the pickup', 'Boost the channel, then cut the ringing pitch hard with EQ', `Move the mic much farther away so the ${n.one} sounds cleaner and more open`],
      correct: 'Lower the level, then move or aim the mic, or use more of the pickup',
      explain: 'Bring the level down first. Then bring a directional mic closer, aim its rejection at the wedge and mute unused mics — or use more of the pickup.',
      why: {
        'Boost the channel, then cut the ringing pitch hard with EQ': 'More gain makes feedback worse. Lower it, then move or re-aim the mic.',
        [`Move the mic much farther away so the ${n.one} sounds cleaner and more open`]: `With the mic farther away, the ${n.one} is weaker compared with the stage sound, so feedback comes sooner.`,
      },
    },
    {
      id: `${p}.sym.clip`,
      observation: `The mic clip marks the finish, or touches the player`,
      firstChecks: 'Stop; remove it with the player and use a compatible mount or a stand.',
      options: ['Stop, let the player help remove it, and change the mount', 'Pad it with some tape and carry on to the end of the song', 'Tighten it a little further so that it stops moving'],
      correct: 'Stop, let the player help remove it, and change the mount',
      explain: `A clip must suit the ${n.one}’s depth and finish, and the owner must agree to it. If it marks the finish or rattles, stop and use a compatible mount or a stand.`,
      why: {
        'Pad it with some tape and carry on to the end of the song': 'Tape on a finish can damage it too. Stop and change the mount.',
        'Tighten it a little further so that it stops moving': 'Over-tightening is how finishes get marked. Remove it.',
      },
    },
  ];
}

/** The one-mic setup order, with the power and gain rules. */
export function setupOrder(p: string, n: Noun, placeStep: string): OrderTask {
  return {
    id: `${p}.prac.order`,
    page: 'practice',
    prompt: `Tap the steps of a one-mic ${n.one} setup in the order you would do them.`,
    steps: [
      { text: 'Ask the player about the part, the playing style, singing, movement and the sound they want', early: `Start with the player and the ${n.one}.` },
      { text: 'Choose a mic whose pattern and power suit the job, and a secure stand or an approved clip', early: 'Choose the mic once you know the part and the room.' },
      { text: placeStep, early: 'You need a chosen mic before you can place it.' },
      { text: 'Mute the outputs and lower the monitoring; then switch phantom power on if the mic needs it', early: 'Power comes after the mic is placed and connected — with the outputs muted first.' },
      { text: 'Set input gain on the loudest passage, with headroom; check soft notes', early: 'Gain is set once the mic is connected and powered.' },
      { text: 'Compare a few positions, one change at a time, at matched levels', early: 'Compare only once the level is set safely — and at matched levels, so louder does not win.' },
      { text: 'Secure the stand and cable; recheck the whole performance and movement', early: 'Secure it last, then watch the whole performance again.' },
    ],
    explain: 'This is a sensible order. Before you connect or disconnect a mic or switch phantom power on or off, mute the outputs and lower the monitoring, and follow your own equipment’s manual. Set the gain for the loudest passage with headroom, and check that the softest notes sit above the noise.',
  };
}

export const POWER_REASON: SetupReason = { id: 'r.power', label: 'This input gives the mic the power it needs (phantom, or none)', role: 'required', feedback: 'Say how the mic is powered: the condensers here need phantom; a dynamic needs none.' };
export const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point for this kind of mic, measured from the right spot', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
export const clearReason = (what: string): SetupReason => ({ id: 'r.clear', label: `The mic, mount and cable stay clear of ${what}`, role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' });
export const brandReason = (n: Noun): SetupReason => ({ id: 'r.brand', label: `It is the brand most engineers reach for on ${n.the}`, role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' });
export const LOUD_REASON: SetupReason = { id: 'r.loud', label: 'It will give the loudest sound of any position', role: 'wrong', feedback: 'Loudness does not make a setup pass. Level comes from gain, and the loudest spot is often the least balanced.' };

export const STRINGS_PREDICT = {
  microphone: { prompt: 'Before you move anything: where will a supercardioid pick up LEAST?', options: ['Straight behind it (180°)', 'Toward the rear, off to one side', 'At its sides (90°)'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  context: { prompt: 'Where will this supercardioid reject the floor wedge best?', options: ['Straight behind the mic', 'Toward the rear, off to one side', 'At the sides of the mic'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'If you flip the polarity of mic B (the second mic), what happens to the delay Δt?', options: ['It gets longer', 'It stays the same', 'It goes to zero'], after: 'Flip MIC B POLARITY both ways, then move a mic. Watch which readout each action changes.' },
} as const;

export const ACCURACY = (n: Noun, picture: string) =>
  `ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every ${n.one}, player and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: ${picture}, a player whose reach is drawn roughly, mic patterns and the two-mic comb filter as textbook shapes, and the vibrations drawn larger so you can see them. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.`;

const STAGE: Provenance = { kind: 'illustrative', reason: 'a typical small stage; no source gives the positions' };

/** The stage sources every string lesson uses (lesson frame): a floor wedge
 *  downstage facing the player, and — when the player sings — their voice. */
export function stringsWedges(sc: GuitarScene, n: Noun, opts: { wedgeZ?: number; wedgeX?: number; voice?: boolean } = {}): Wedge[] {
  const lap = sc.o.lap;
  // The audience side is +z in both postures (lap: z = the guitar's y, the
  // treble edge faces away from the player).
  const out: Wedge[] = [
    {
      id: 'wedge',
      label: 'the player’s floor wedge, downstage, facing the player',
      short: 'WEDGE',
      p: { x: opts.wedgeX ?? 120, y: sc.floorY, z: opts.wedgeZ ?? 1200 },
      lift: 150,
      faces: { x: 0, y: 0, z: -1 },
      note: `On the floor in front of the player, facing back at them. For a mic aimed at the ${n.one}, the wedge is ${lap ? 'off to its side and below' : 'behind and below'} — where a pattern’s rejection can help.`,
      prov: STAGE,
    },
  ];
  if (opts.voice !== false) {
    const m = sc.o.P(sc.fit.mouth);
    out.push({
      id: 'voice',
      label: 'the player’s own voice (a singing player)',
      short: 'VOICE',
      p: m,
      lift: 0,
      faces: { x: 0, y: 0, z: 1 },
      note: `Just above the ${n.one}, nearer the player than the mic: in the front half of a cardioid or supercardioid aimed at the ${n.one}, so the mic’s null cannot reach the voice. Plan the balance instead — or, in a studio, tilt a Figure-8 so its side null faces the mouth.`,
      prov: STAGE,
      glyph: 'none',
    });
  }
  return out;
}

/** The body's collision slices of one variant (the context page's "in path"). */
export function bodyShield(model: InstrumentModel, v: VariantId): string[] {
  return model.parts.filter((p) => p.variants?.includes(v) && /\.body\d+$/.test(p.id)).map((p) => p.id);
}

/** A typical plan round a string player: laid out in stagePlanModel.ts
 *  (the plan's overlap test reads the same numbers). */
export { stringsPlan } from './stagePlanModel.ts';

/** The family's words on the shared pages (copy.words), with the noun. */
export function familyWords(n: Noun): import('../../../engine/model/copy.ts').FamilyWords {
  return {
    instrument: n.one,
    player: n.player,
    reference: 'point',
    inside: 'inside the body',
    outside: `in front of the ${n.one}`,
    axis: 'the line to the point it is measured from',
    facing: `facing the ${n.one}`,
    shield: `${n.one} in path`,
    mountStand: 'Mount: a stand and boom, kept clear of both hands, the neck’s path and the player’s view',
    mountClip: `Mount: a clip made for this ${n.one}’s depth and edge — only with the owner’s OK`,
    sheet: `Use this sheet with a real ${n.one}. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.`,
    viewSide: 'Front view',
    viewTop: 'View from above',
  };
}
