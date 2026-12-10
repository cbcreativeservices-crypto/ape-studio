/**
 * HEADPHONES PUT ON MID-SOUND (owner 2026-12-05: "our users need to connect
 * with headphones MUCH easier and consistent"). Android closes the engine's
 * stream when the sound moves to headphones; the engine keeps the tone
 * generator's source and the effect, so starting the generator again carries
 * the same sound on, now on the headphones, like any music app.
 *
 * Loaded by AudioOutputGate only when that happens (a `require` inside the
 * handler), so it adds nothing to app start. Started through the house fence:
 * a mute or stop that lands meanwhile wins.
 */
import { ApeDsp } from '../../../modules/ape-dsp';
import { isAudioOutputEnabled } from './audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';

/**
 * Start the tone generator again on the new route. True = it is sounding.
 * `stillWanted` (pass 1b audit, 2026-12-09): the gate's "the same lab still
 * owns the output and nothing was stopped since the tone was last heard".
 * Checked before the start and again by the fence after it, so a ■ or a
 * closed lab during the route wait never brings the tone back.
 */
export async function restartGenOnHeadphones(stillWanted: () => boolean = () => true): Promise<boolean> {
  try {
    if (!stillWanted()) return false;
    const r = await startFenced({
      start: () => ApeDsp.genStart(),
      stop: () => void ApeDsp.genStop(),
      isCurrent: () => isAudioOutputEnabled() && stillWanted(),
    });
    return r.status === 'started';
  } catch {
    return false;
  }
}
