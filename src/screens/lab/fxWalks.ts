/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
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
import { controlCard, tourWith } from '../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk, WalkStep } from '../../features/lab/walkthrough/types';
import { DELAY_SCREEN_GUIDES } from './delayScreenGuides';
import { CHORUS_WALK } from './walks/chorusWalk';
import { FLANGER_WALK } from './walks/flangerWalk';
import { REVERB_WALK } from './walks/reverbWalk';
import { EQ_WALK } from './walks/eqWalk';
import { PHASER_WALK } from './walks/phaserWalk';
import { COMPRESSION_WALK } from './walks/compressionWalk';
import { GATE_WALK } from './walks/gateWalk';
import { LIMITER_WALK } from './walks/limiterWalk';
import { DISTORTION_WALK } from './walks/distortionWalk';
import { PHASE_WALK } from './walks/phaseWalk';
import { STEREO_WALK } from './walks/stereoWalk';

/** The lab's guided steps as walk steps (each must carry its id). */
function stepsOf(labId: LabId): WalkStep[] {
  // The walk says `walkDo` when there is one (types.ts StepWiring.walkDo).
  return (LAB_LESSONS[labId].steps ?? []).map((s, i) => ({ ...s, id: s.id ?? `${labId}.step${i + 1}`, ...(s.walkDo ? { do: s.walkDo } : null) }));
}

/**
 * DELAY · EXPLORE. Display geometry (fxAnim FlowScene / EchoFlow): the flow
 * scene is FLOW_H = 118 pt tall, centered in the 160 pt 'S' glass (FxStage);
 * the green DELAY stage stands at STAGE_FRAC = 0.42 of the width; OUT and
 * its seconds ruler run from just right of the stage to the right edge. So
 * `glass:out` = x 0.43 → 1.0 and the scene's height (≈ 0.12 → 0.88 of the
 * glass); with PING-PONG on, the L and R lanes are the top and bottom halves
 * of that same box. `glass:in` = IN, from the left edge to just before the
 * stage (x 0 → 0.40).
 *
 * TAP TARGETS (owner 2026-11-29, tapTargets.ts): every card and step that
 * says tap / press / open / pick / switch / slide lists what it names, in its
 * words' order; the steps' lists live with their words in content.ts.
 *
 * TOUR (owner 2026-11-29): the display, the readouts, then ONE card per
 * control in dock order — the TIME slider (with − / +), TIME, FDBK, MIX,
 * COLOR, SOURCE — and the header ▶. Each lights its control, its readout and
 * the part of the display that changes (the control → display connection).
 */
/**
 * The Tour lines that describe the clicks and echoes on the glass assume the
 * CLICK source (owner 2026-11-29: "it says each gray click — but there isn't
 * any shown"; walkthrough/requires.ts). With PINK NOISE or SINE the glass
 * draws a steady band and says TRY CLICK: the card keeps its line and adds
 * this one, saying what is showing and how to get the clicks back.
 */
const CLICK_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'click' },
  restore: 'A steady sound shows as a band, not as separate clicks. To see the clicks, tap SOURCE and pick CLICK 120.',
  tap: ['key:src', 'chip:src'],
};

export const DELAY_WALK: Walk = {
  id: 'delay.explore',
  version: 1,
  title: 'DELAY LAB',
  intro: DELAY_SCREEN_GUIDES.explore.intro,
  // The opening card (owner 2026-11-29): calm, no controls named. The
  // "watch the OUT side" idea lives on THE DISPLAY card; "run it again" on the end card.
  walkIntro: {
    learn: 'How an echo works, and how to time it to music.',
    // Owner's pick, 2026-11-29 ("Hands-on promise").
    next: 'You’ll set the echoes yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears (k as in DARK 2k).
  abbreviations: { FDBK: 'FEEDBACK', ms: 'milliseconds', k: '1,000 hertz', Hz: 'hertz', BPM: 'beats per minute' },
  tour: tourWith({
    display: {
      line: 'This is the display. The click comes in at IN, goes through the green DELAY stage and leaves at OUT. Watch the OUT side. Each gray click is followed by a blue echo, a copy of it played a moment later.',
      introduces: ['display'],
      requires: [CLICK_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show TIME, FDBK (FEEDBACK) and MIX. These are the three settings that change the echoes. Long-press one for its lesson.',
      introduces: ['bezel:time', 'bezel:fdbk', 'bezel:mix'],
      // About the readouts, true whatever the source: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for TIME (owner 2026-11-29: "I have to do the TIME stage twice"):
    // the TIME key and its slider are one control to the student — TIME is
    // already on the slider when the page opens — so one card introduces both
    // and pulses the slider. "Tap TIME first" lives only in the steps' restore
    // lines, where the slider may hold another fader.
    {
      id: 'time',
      anchor: ['lane:time', 'key:time', 'bezel:time', 'glass:out'],
      title: 'TIME',
      line: 'TIME sets the gap between each click and its echo. Drag the slider, or tap − and +, to set 80 to 500 ms (milliseconds). Watch the gap change on the OUT side: the echo is heard later at a longer TIME.',
      introduces: ['lane:time', 'key:time'],
      tapTargets: ['lane:time'],
      requires: [CLICK_ON_GLASS],
    },
    controlCard('fdbk', 'key:fdbk', 'FDBK (FEEDBACK)', 'Tap FDBK. A row of settings opens. Pick 0%, 25%, 50% or 75%. FDBK sends each echo back into the delay to make the next one. More FDBK means more echoes after each click. Watch the OUT side.', ['bezel:fdbk', 'glass:out'], ['key:fdbk'], [CLICK_ON_GLASS]),
    controlCard('mix', 'key:mix', 'MIX', 'Tap MIX. A row of settings opens. Pick 25%, 50% or 100% WET. MIX sets how loud the echoes are compared with the click. Watch the OUT side.', ['bezel:mix', 'glass:out'], ['key:mix'], [CLICK_ON_GLASS]),
    controlCard('color', 'key:color', 'COLOR', 'Tap COLOR. Two rows of settings open. Pick PING-PONG OFF or ON (L↔︎R). Pick REPEAT DAMPING DARK 2k, TAPE 6k or OFF 20k (k = 1,000 hertz). ON splits OUT into L and R lanes. DARK makes echoes duller.', ['glass:out'], ['key:color'], [CLICK_ON_GLASS]),
    controlCard('src', 'key:src', 'SOURCE', 'Tap SOURCE. A row of settings opens. Pick CLICK 120, PINK NOISE or SINE 220 Hz (hertz). Watch the sound come in at IN.', ['glass:in'], ['key:src'], []),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to hear the source through the delay. Then tap the play button again to stop the sound. The display moves either way, with the sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  steps: stepsOf('delay'),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.43, y: 0.1, w: 0.57, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
  },
  paramControls: { pingpong: 'color', repeatdamping: 'color', source: 'src', playing: 'play', tempo: 'src' },
  labels: { time: 'TIME', fdbk: 'FDBK', mix: 'MIX', color: 'COLOR', src: 'SOURCE', pingpong: 'PING-PONG', repeatdamping: 'REPEAT DAMPING' },
  introduces: ['display', 'bezel:time', 'bezel:fdbk', 'bezel:mix', 'lane:time', 'key:time', 'key:fdbk', 'key:mix', 'key:color', 'key:src', 'play'],
};

const FX_WALKS: Partial<Record<LabId, Walk>> = {
  delay: DELAY_WALK,
  // Wave 1 (owner go 2026-11-29): each lab's walk in its own file (walks/).
  ...(REVERB_WALK ? { reverb: REVERB_WALK } : null),
  ...(CHORUS_WALK ? { chorus: CHORUS_WALK } : null),
  ...(FLANGER_WALK ? { flanger: FLANGER_WALK } : null),
  ...(EQ_WALK ? { eq: EQ_WALK } : null),
  ...(PHASER_WALK ? { phaser: PHASER_WALK } : null),
  ...(COMPRESSION_WALK ? { compression: COMPRESSION_WALK } : null),
  ...(GATE_WALK ? { gate: GATE_WALK } : null),
  ...(LIMITER_WALK ? { limiter: LIMITER_WALK } : null),
  ...(DISTORTION_WALK ? { distortion: DISTORTION_WALK } : null),
  ...(PHASE_WALK ? { phase: PHASE_WALK } : null),
  ...(STEREO_WALK ? { stereo: STEREO_WALK } : null),
};

/** The walk for an effect lab's EXPLORE page, or undefined (no walk yet). */
export function fxWalkFor(labId: LabId): Walk | undefined {
  return FX_WALKS[labId];
}
