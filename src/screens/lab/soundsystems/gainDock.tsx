/**
 * The gain-structure chain on the Rack Unit — shared by LEARN chapter 10 and
 * OPERATE's "establish gain structure", which set the same six controls on
 * the same chain of meters.
 *
 * ONE key does chooser-then-slider (owner 2026-08-30): STAGE opens the list
 * of adjustable stages; picking one closes the list and binds the lane to
 * that stage's control, in its own range, with its unity as the double-tap
 * home. The meter under the learner's thumb wears an amber underline on the
 * glass, so cause and effect are one gesture apart.
 */
import { colors } from '../../../theme/tokens';
import { GAIN_STAGES, gainVerdictCopy, type GainNode, type GainSettings, type GainStageId, type GainVerdict } from '../../../features/soundsystems/operate';
import { levelColorForDb } from '../../../features/tools/levelColor';
import type { BezelItem, DockParam } from '../rack/rackTypes';
import { lanePos, laneVal } from './rackLayout';

const STAGE_BLURB: Record<GainStageId, string> = {
  source: '',
  preamp: 'The one control that adds gain to a mic-level signal. Set it once, to suit the source. If it is too low, every later stage amplifies the hiss. If it is too high, every later stage passes on the clipping.',
  fader: 'The channel’s level in the mix. Near unity when the preamp is right; a fader far from 0 often means a preamp set wrong.',
  main: 'The main bus level. At unity, it passes the sum of the channels without changing the level.',
  procIn: 'The processor’s input trim. Leave it at unity for a nominal +4 dBu signal; any other setting usually makes up for a mistake upstream.',
  procOut: 'The processor’s output trim, feeding the amplifier. Leave it at unity. The limiter is set at this stage, from the cabinet’s ratings.',
  amp: 'The amplifier’s input attenuator. Set it so the amplifier is the LAST stage to clip: around −18 dB here, a little below −16 dB, where it would clip at the same moment as a console that clips at +20 dBu.',
  speaker: '',
};

export const ADJUSTABLE_STAGES = GAIN_STAGES.filter((s) => s.min != null && s.max != null);

/** The STAGE key: a fader-with-chooser bound to `stage`'s control. */
export function gainStageParam(settings: GainSettings, setSettings: (fn: (s: GainSettings) => GainSettings) => void, stage: GainStageId, setStage: (id: GainStageId) => void): DockParam {
  const spec = GAIN_STAGES.find((s) => s.id === stage) ?? ADJUSTABLE_STAGES[0];
  const min = spec.min ?? 0;
  const max = spec.max ?? 0;
  const v = settings[spec.id] ?? spec.unity;
  const short = (db: number) => `${db > 0 ? '+' : ''}${db}`;
  return {
    kind: 'fader',
    id: 'stage',
    label: spec.id === 'preamp' ? 'PREAMP' : spec.id === 'fader' ? 'FADER' : spec.id === 'main' ? 'MAIN' : spec.id === 'procIn' ? 'PROC IN' : spec.id === 'procOut' ? 'PROC OUT' : 'AMP',
    value: lanePos(v, min, max),
    onChange: (p) => {
      const db = laneVal(p, min, max, 1);
      setSettings((s) => (s[spec.id] === db ? s : { ...s, [spec.id]: db }));
    },
    format: (p) => `${short(laneVal(p, min, max, 1))} dB · ${spec.label}${laneVal(p, min, max, 1) === spec.unity ? ' · unity' : ''}`,
    formatShort: (p) => `${short(laneVal(p, min, max, 1))} dB`,
    home: lanePos(spec.unity, min, max),
    chooser: {
      title: 'WHICH STAGE',
      options: ADJUSTABLE_STAGES.map((s) => ({ id: s.id, label: `${s.label} · ${short(settings[s.id] ?? s.unity)} dB`, blurb: STAGE_BLURB[s.id] })),
      selectedId: spec.id,
      onSelect: (id) => setStage(id as GainStageId),
    },
  };
}

/** Headroom, at the stage with the least, at which the HEADROOM readout turns
 *  from orange to green. One number for the colour, the LEARN verdict and the
 *  goals on both gain pages (D41 #24, 2026-11-01). */
export const HEADROOM_GOOD_DB = 12;

/** The headroom figure as printed: rounded DOWN, so a shortfall (11.6) can
 *  never read as the target it missed. The verdict and colour keep the exact
 *  value from `leastHeadroomDb`. */
const shownHeadroomDb = (db: number) => Math.floor(db);

/** The least headroom anywhere in the chain, dB. */
export function leastHeadroomDb(chain: GainNode[]): number {
  return Math.min(...chain.map((n) => n.headroomDb));
}

/** LEARN's reading: the shared verdict, except that a clean, quiet chain with
 *  less than HEADROOM_GOOD_DB at some stage reads TIGHT, not OK — the OK copy
 *  promises "headroom at every stage", and the HEADROOM readout is orange. */
export type GainReading = GainVerdict | 'tight';

export function gainReading(chain: GainNode[], verdict: GainVerdict): GainReading {
  return verdict === 'ok' && leastHeadroomDb(chain) < HEADROOM_GOOD_DB ? 'tight' : verdict;
}

export function gainReadingCopy(r: GainReading, chain: GainNode[]): string {
  if (r !== 'tight') return gainVerdictCopy(r, chain);
  const least = leastHeadroomDb(chain);
  const at = chain.reduce((a, n) => (n.headroomDb < a.headroomDb ? n : a), chain[0]);
  return `Clean and low in hiss, but too little headroom: the ${at.label.toLowerCase()} is only ${shownHeadroomDb(least)} dB below its clip line, and a louder moment than this peak would clip it. Leave at least ${HEADROOM_GOOD_DB} dB at every stage — take a few dB off the gain that put it there, usually the preamp.`;
}

/** The chain's four bezel readouts. */
export function gainBezel(chain: GainNode[], verdict: GainReading, extra?: BezelItem): BezelItem[] {
  const last = chain[chain.length - 1];
  const least = shownHeadroomDb(leastHeadroomDb(chain));
  const vTint = verdict === 'ok' ? colors.green : verdict === 'clipping' ? colors.red : colors.orange;
  return [
    { k: 'AT SPEAKER', v: `${Math.round(last.levelDbu)} dBu`, tint: levelColorForDb(last.levelDbu, -40, 20), flex: 1.1 },
    extra ?? { k: 'ABOVE NOISE', v: `${Math.round(last.snrDb)} dB`, tint: last.snrDb < 70 ? colors.orange : colors.green, flex: 1.1 },
    { k: 'HEADROOM', caption: 'room to clip', v: chain.some((n) => n.clipped) ? 'CLIP' : `${least} dB`, tint: chain.some((n) => n.clipped) ? colors.red : leastHeadroomDb(chain) >= HEADROOM_GOOD_DB ? colors.green : colors.orange },
    { k: 'VERDICT', v: verdict.toUpperCase(), tint: vTint },
  ];
}
