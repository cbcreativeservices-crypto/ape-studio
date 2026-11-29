/**
 * The effect labs' guided walkthroughs (owner plan 2026-11-29). WAVE 0 = the
 * Delay lab's EXPLORE page only; the other eleven effect labs follow in wave 1
 * (H6) once the owner has tried the pilot.
 *
 * Pure data (no React): the tests import it. The Try steps are the lab's own
 * GUIDED STEPS (content.ts), word for word, with their wiring inline there.
 *
 * Names: a dock key, a readout and a done rule name an effect control by its
 * dock label in lower case, letters and digits only (FxLabScreen fxWalkName):
 * TIME → time, FDBK → fdbk, MIX → mix, PING-PONG → pingpong, REPEAT DAMPING →
 * repeatdamping; the COLOR group key → color; SOURCE → src.
 */
import { LAB_LESSONS } from '../../features/lab/guidedLessons/content';
import type { LabId } from '../../features/lab/guidedLessons/types';
import { tourWith } from '../../features/lab/walkthrough/defaultTour';
import type { Walk, WalkStep } from '../../features/lab/walkthrough/types';
import { DELAY_SCREEN_GUIDES } from './delayScreenGuides';

/** The lab's guided steps as walk steps (each must carry its id). */
function stepsOf(labId: LabId): WalkStep[] {
  return (LAB_LESSONS[labId].steps ?? []).map((s, i) => ({ ...s, id: s.id ?? `${labId}.step${i + 1}` }));
}

/**
 * DELAY · EXPLORE. Display geometry (fxAnim FlowScene / EchoFlow): the flow
 * scene is FLOW_H = 118 pt tall, centered in the 160 pt 'S' glass (FxStage);
 * the green DELAY stage stands at STAGE_FRAC = 0.42 of the width; ▸ OUT and
 * its seconds ruler run from just right of the stage to the right edge. So
 * `glass:out` = x 0.43 → 1.0 and the scene's height (≈ 0.12 → 0.88 of the
 * glass); with PING-PONG on, the L and R lanes are the top and bottom halves
 * of that same box.
 */
export const DELAY_WALK: Walk = {
  id: 'delay.explore',
  version: 1,
  title: 'DELAY LAB',
  intro: DELAY_SCREEN_GUIDES.explore.intro,
  tour: tourWith({
    display: {
      line: 'The display: your click enters at IN ▸, passes the green DELAY stage and leaves at ▸ OUT with its echoes.',
      introduces: ['display'],
    },
    readouts: {
      line: 'The readouts show TIME, FDBK and MIX, the three settings that shape the echoes. Long-press one for its lesson.',
      introduces: ['bezel:time', 'bezel:fdbk', 'bezel:mix'],
    },
    controls: {
      line: 'Slide the TIME fader; tap FDBK, MIX, COLOR or SOURCE for their choices. ▶ at the top plays the sound.',
      introduces: ['key:time', 'key:fdbk', 'key:mix', 'key:color', 'key:src', 'play'],
    },
  }),
  steps: stepsOf('delay'),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.43, y: 0.1, w: 0.57, h: 0.8 },
  },
  introduces: ['display', 'bezel:time', 'bezel:fdbk', 'bezel:mix', 'key:time', 'key:fdbk', 'key:mix', 'key:color', 'key:src', 'play'],
};

const FX_WALKS: Partial<Record<LabId, Walk>> = {
  delay: DELAY_WALK,
};

/** The walk for an effect lab's EXPLORE page, or undefined (no walk yet). */
export function fxWalkFor(labId: LabId): Walk | undefined {
  return FX_WALKS[labId];
}
