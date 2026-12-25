/**
 * The words the shared pages say for a suspended-metal instrument where they
 * would otherwise say "drum" (engine/model/copy.ts FamilyWords). Learner
 * text: the starting-points voice, no source or brand names.
 */
import type { FamilyWords } from '../../../engine/model/copy.ts';

export function metalWords(noun: string, player: string): FamilyWords {
  return {
    instrument: noun,
    player,
    reference: noun.toUpperCase(),
    inside: `inside the space the ${noun} moves through`,
    outside: `outside the ${noun}`,
    axis: `the line straight out of the ${noun}`,
    facing: `facing the ${noun}`,
    shield: `${noun} in path`,
    mountStand: 'Mount: a stand of its own, clear of the whole playing motion — not clipped to the instrument, the line it hangs on or its frame without the owner’s agreement',
    mountClip: 'Mount: nothing is clipped to the instrument, the line it hangs on or its frame without the owner’s agreement',
    sheet: 'Use this sheet with a real instrument. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    viewSide: 'Side view,',
    viewTop: 'Top view',
  };
}
