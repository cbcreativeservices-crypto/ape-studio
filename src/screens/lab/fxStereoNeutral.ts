/**
 * D41 DEFENSIVE (owner ruling 2026-12-02, labsSound [LEAD]): engine params
 * PERSIST across labs, so a lab writes every param it relies on when it arms.
 * The Noise, Oscillator, FM, Signal Chain, Cymatics, EQ-audition and Digital
 * (analog page) generators rely on a plain MONO voice: no stereo spread (the
 * FX labs' Chorus/Stereo) and no L/R pair (Harmonograph, Foundations). Today
 * those labs clear them on their own stop; this makes each arm safe anyway.
 * An older engine ignores keys it does not know.
 */
import type { GenParams } from '../../../modules/ape-dsp';

export const GEN_STEREO_OFF: GenParams = { stereoSpreadRad: 0, stereo: { on: false, fL: 440, fR: 440 } };
