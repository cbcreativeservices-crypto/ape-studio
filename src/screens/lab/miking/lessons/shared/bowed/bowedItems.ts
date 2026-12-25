/**
 * THE BOWED FAMILY'S SHARED CHECKS — items that read the same on a violin,
 * a viola, a cello and a double bass, with the instrument's own words
 * dropped in. Each lesson adds its instrument-specific items (lesson.ts).
 *
 * Item-writing rules (LESSON_JOURNEY §5, tested): the correct option is
 * never much longer than the others; wrong options are real misconceptions
 * without "always / any / never / every"; no brand or model; every wrong
 * option has its own explanation; reasoning, not the recall of a number.
 * Starting-points voice (owner ruling 2026-10-04): no sources on screen.
 */
import type { DiagnosticItem, MikingScenario, SourcePageId, SetupReason, Symptom } from '../../../engine/model/types.ts';
import { micRatingCheck } from '../../../engine/model/sharedItems.ts';

export type Words = {
  /** "cello" */
  noun: string;
  /** "cellist" */
  player: string;
  /** "the bow’s sweep and the bow arm" / "the plucking hand" */
  moving: string;
};

export const hearingCheck = (id: string, w: Words): MikingScenario =>
  micRatingCheck({ id, page: 'setting', mic: `${w.noun} mic`, loudest: `the loudest ${w.noun} passage` });

export const hearingDiag = (id: string, w: Words): DiagnosticItem => ({
  id,
  covers: 'setting',
  critical: true,
  prompt: `Your ${w.noun} mic is rated to a very high maximum SPL. What does that tell you about a long, loud soundcheck?`,
  options: ['Nothing — that is the mic’s distortion limit, not a hearing limit', 'It is safe for as long as the stage stays below the mic’s rated level', 'Your ears are safe as long as the mic is nearer the speaker than you are'],
  correct: 'Nothing — that is the mic’s distortion limit, not a hearing limit',
  explain: 'Max SPL says when the MIC distorts. For people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where the person listens.',
  why: {
    'It is safe for as long as the stage stays below the mic’s rated level': 'A mic rating is not a hearing limit. For people, NIOSH advises no more than 85 dBA over 8 hours, halving the time for every 3 dB more; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
    'Your ears are safe as long as the mic is nearer the speaker than you are': 'Where the mic sits says nothing about your ears. Measure where the person listens, and keep levels and time down.',
  },
});

export const superNull = (id: string, page: SourcePageId, target: string): MikingScenario => ({
  id,
  page,
  prompt: `With a supercardioid, where should the ${target} sit for the most rejection?`,
  options: ['Toward the rear, off to one side of the axis (near 125°)', 'Directly behind the mic, on its rear axis, 180° from its front', 'Beside the mic, square to its front (90°)'],
  correct: 'Toward the rear, off to one side of the axis (near 125°)',
  explain: 'A supercardioid’s deepest rejection is off the rear axis (near 125°); straight behind the mic, a small rear lobe still picks up some sound. Check your mic’s actual pattern before you aim it, and remember that a real null is not as deep as the drawing shows.',
  why: {
    'Directly behind the mic, on its rear axis, 180° from its front': 'A cardioid rejects most straight behind; a supercardioid has a small rear lobe there.',
    'Beside the mic, square to its front (90°)': 'At 90° the mic still picks up a fair amount. The rejection deepens toward the rear, off the axis.',
  },
});

export const polarityDelay = (id: string): MikingScenario => ({
  id,
  page: 'twoMic',
  prompt: 'You flip mic B’s polarity. What happens to the arrival-time difference between the two mics?',
  options: ['Nothing: polarity flips the sign; the delay stays the same', 'It drops to zero, so the two arrivals line up exactly in the sum', 'The delay is cut in half: the flipped copy cancels half of it'],
  correct: 'Nothing: polarity flips the sign; the delay stays the same',
  explain: 'Polarity reverses the signal’s sign; it does not remove a delay caused by sound reaching the mics at different times. The notches and peaks swap places, but Δt stays the same.',
  why: {
    'It drops to zero, so the two arrivals line up exactly in the sum': 'Flipping polarity changes the sign, not when the sound arrives — the mics are still where they were.',
    'The delay is cut in half: the flipped copy cancels half of it': 'Flipping polarity does not change the timing. Only moving a mic changes when the sound arrives.',
  },
});

export const matchedLevels = (id: string): MikingScenario => ({
  id,
  page: 'twoMic',
  prompt: 'With mic B inverted, the pair sounds fuller and reads 2 dB louder. What do you conclude?',
  options: ['Nothing yet: match the levels, then compare both states in mono', 'Inverted is the right setting for this sound source, so keep it', 'Normal polarity was wrong, because it was quieter'],
  correct: 'Nothing yet: match the levels, then compare both states in mono',
  explain: 'The louder polarity state usually sounds “better” at first. Compare at matched level, in mono, across the source’s full range. Try moving a mic before you rely on the polarity switch.',
  why: {
    'Inverted is the right setting for this sound source, so keep it': 'No single polarity setting is always right: the result depends on where the mics are.',
    'Normal polarity was wrong, because it was quieter': 'Quieter is not wrong. Match levels, then judge which state keeps the body.',
  },
});

export const gainCheck = (id: string, w: Words): MikingScenario => ({
  id,
  page: 'practice',
  prompt: `Quiet passages sit well below the overload light, but the ${w.player}’s loudest passage lights it. What do you do?`,
  options: ['Lower the input gain, or use a pad the manual allows, and re-check', 'Pull the channel fader down until the loudest passage sounds clean again', `Ask the ${w.player} to play the loud passage more softly`],
  correct: 'Lower the input gain, or use a pad the manual allows, and re-check',
  explain: 'Set the input gain with headroom for the loudest passage the player will play, and watch the overload light. A lowered fader does not undo clipping at the input.',
  why: {
    'Pull the channel fader down until the loudest passage sounds clean again': 'The overload happens at the input, before the fader. A lower fader only makes the clipped sound quieter.',
    [`Ask the ${w.player} to play the loud passage more softly`]: 'Set gain for the strongest passages the player intends to play — not for a gentler soundcheck.',
  },
});

export const removeDelay = (id: string): MikingScenario => ({
  id,
  page: 'practice',
  prompt: 'Two mics on one source sound thin together. Which change shrinks the arrival-time difference itself?',
  options: ['Moving a mic so the two paths are closer to equal', 'Flipping the polarity switch on one of the two microphones', 'Turning the farther mic up until it matches'],
  correct: 'Moving a mic so the two paths are closer to equal',
  explain: 'Only the paths set the delay. Polarity swaps the notches and peaks; level changes their depth; neither removes the delay.',
  why: {
    'Flipping the polarity switch on one of the two microphones': 'Flipping polarity turns the signal upside down; it swaps the notches and peaks but does not remove the delay.',
    'Turning the farther mic up until it matches': 'Level changes the depth of the notches, not where they are or the delay behind them.',
  },
});

export const nullOnPaper = (id: string, target: string): MikingScenario => ({
  id,
  page: 'practice',
  prompt: `The ${target} sits about 125° off a supercardioid’s front axis. What can you expect?`,
  options: ['Strong rejection on paper; in reality less, and often least in the lows', `Silence from the ${target}, because it sits in the null`, 'More of it than straight behind the mic, where the rejection is strongest'],
  correct: 'Strong rejection on paper; in reality less, and often least in the lows',
  explain: 'A null is infinitely deep only on paper. Real mics reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
  why: {
    [`Silence from the ${target}, because it sits in the null`]: 'A null is infinitely deep only on paper. Real mics reject far less.',
    'More of it than straight behind the mic, where the rejection is strongest': 'Straight behind, a supercardioid has a small rear lobe; its deepest rejection is off the rear axis.',
  },
});

export const feedbackSymptom = (id: string, w: Words): Symptom => ({
  id,
  observation: 'Feedback, or too much stage sound in the mic',
  firstChecks: 'Lower the offending level; change where the mic, monitor and instrument sit, and the number of open mics. The body can reflect the monitor into the mic.',
  options: ['Lower the level, then move the mic and mute spare mics', `Boost the ${w.noun} channel so it covers the ringing`, 'Swap to an omni mic, which is less likely to start feeding back'],
  correct: 'Lower the level, then move the mic and mute spare mics',
  explain: `Feedback is a loop: the mic hears the speaker and sends that sound out again. Reduce the level first, then move the mic or the monitor, and mute any mics you do not need. The player’s body and the ${w.noun} can reflect a monitor’s sound into a mic, even one aimed away from that monitor. Avoid uncontrolled feedback.`,
  why: {
    [`Boost the ${w.noun} channel so it covers the ringing`]: 'More gain makes the feedback worse. Lower the level first.',
    'Swap to an omni mic, which is less likely to start feeding back': 'An omni has no null to aim at the monitor: it usually makes feedback more likely, not less.',
  },
});

export const hollowSymptom = (id: string): Symptom => ({
  id,
  observation: 'Two mics (or a mic and a pickup) sound hollow together',
  firstChecks: 'Solo each; sum in mono; rebalance and move a mic; then check polarity or timing.',
  options: ['Solo each, sum in mono, move or rebalance, then try polarity', 'Flip one polarity switch and leave it that way', 'Boost the low end on both channels until the body comes back'],
  correct: 'Solo each, sum in mono, move or rebalance, then try polarity',
  explain: 'Different arrival times (and a pickup’s own electronics) make some frequencies cancel. Listen to each one alone, then to both together in mono. Move a mic or rebalance the levels first; a polarity switch cannot align every frequency.',
  why: {
    'Flip one polarity switch and leave it that way': 'Flipping polarity is worth a try, but it cannot remove a delay.',
    'Boost the low end on both channels until the body comes back': 'EQ cannot bring back the frequencies that cancel when the two signals are mixed. Move a mic or rebalance the levels first.',
  },
});

export const POWER_REASON: SetupReason = { id: 'r.power', label: 'The channel gives the condenser the phantom power it needs', role: 'required', feedback: 'Say how the mic is powered: these condensers need phantom power (a miniature through its adapter).' };
export const BRAND_REASON = (noun: string): SetupReason => ({ id: 'r.brand', label: `It is the brand most engineers choose for the ${noun}`, role: 'wrong', feedback: 'The brand does not count here: choose a mic by its properties.' });
export const LOUD_REASON: SetupReason = { id: 'r.loud', label: 'It will give the loudest sound of any position', role: 'wrong', feedback: 'Loudness is not a valid reason: level comes from gain, and no single position is the loudest for every source.' };
export const docReason = (from: string): SetupReason => ({ id: 'r.doc', label: `It is a suggested starting point for this kind of mic, measured from ${from}`, role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' });
export const clearReason = (what: string): SetupReason => ({ id: 'r.clear', label: `The mic, mount and cable stay clear of ${what}`, role: 'required', feedback: 'A setup passes only if its mics, stands and cables stay clear.' });
