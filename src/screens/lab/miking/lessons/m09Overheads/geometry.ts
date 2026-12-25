/**
 * M09 DRUM OVERHEADS — where things are (charter §2 layer 2): the shared kit
 * as one scene (lessons/shared/kitScene), framed for overheads, with the
 * stage's two monitors for the live variant. Positions of the monitors are
 * M01's (the same stage across Lab 1: LESSON_JOURNEY §6 stage 3) —
 * ILLUSTRATIVE, never a readout reference.
 */
import type { Wedge } from '../../engine/model/types.ts';
import { KICK_GEOM } from '../m01Kick/geometry.ts';
import { KIT_FLOOR_Y } from '../shared/kitPlanModel.ts';
import { KIT_FILL } from '../shared/kitStage.ts';
import { kitModel } from '../shared/kitScene/kitSceneModel.ts';

export const M09_VIEWS = {
  side: { u0: -1150, u1: 850, v0: -1750, v1: KIT_FLOOR_Y + 30 },
  top: { u0: -1150, u1: 850, v0: -1000, v1: 1100 },
};

export const M09_MODEL = kitModel({
  id: 'kit5overheads',
  name: '5-piece drum kit with overheads',
  variants: [
    { id: 'studio', label: 'STUDIO', blurb: 'A studio room: the overheads may be the main picture of the kit, with close mics adding focus. The room itself can help.' },
    { id: 'live', label: 'LIVE STAGE', blurb: 'A stage with monitors and a PA: overheads add cymbals (and spill) to what the audience already hears from the kit.' },
  ],
  defaultVariant: 'studio',
  views: M09_VIEWS,
  roles: {
    'kit.kick': 'Low in the middle of the kit: a mic above the kit usually hears it last and weakest. The line from the kick through the snare is a useful center line for a pair.',
    'kit.snare': 'The overheads’ usual reference: distances are measured to its center. When the two distances match, its sound reaches each mic at the same moment.',
    'kit.tom1': 'Under the crash on the left. Moving a pair toward the front of the kit brings the rack toms and the cymbals closer.',
    'kit.tom2': 'Under the larger crash. It sits at a different distance from each overhead than the snare does, so its fills arrive at a different time.',
    'kit.floor': 'On the player’s right. The side mic of the floor-tom method sits just beyond its rim, outside the player’s reach.',
    'cym.hihat': 'On the player’s left: close and loud in an overhead on that side. Air puffs out sideways as the two cymbals close.',
    'cym.crash1': 'Hangs high, close to the overheads, and swings when struck. Mics and booms stay clear of the swing.',
    'cym.crash2': 'The highest cymbal here: like the other crash, it hangs close to a mic above the kit. It swings when struck.',
    'cym.ride': 'It hangs over the floor tom and is played a lot on its bow and bell. An overhead on that side hears it strongly.',
    'kit.throne': 'The player sits here. The space above and around it — head, shoulders, the sticks’ reach — is the player’s.',
  },
});

/** The stage's two monitors (M01's positions, ILLUSTRATIVE). */
export const M09_WEDGES: Wedge[] = [
  {
    id: 'fill',
    label: 'the drummer’s own fill monitor, on the floor beside the throne',
    short: 'DRUM FILL',
    p: { x: KIT_FILL.x, y: KIT_FLOOR_Y, z: KIT_FILL.z },
    lift: 150,
    faces: KIT_FILL.faces,
    note: 'Below the side mic and off to one side: the mic’s null can face it if you tilt the mic or change its pattern. Keep the mic looking across at the snare as you do.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout (M01’s position); no source gives it' },
  },
  {
    id: 'downstage',
    label: 'a floor wedge for another player, downstage of the drums, facing upstage',
    short: 'DOWNSTAGE',
    p: { x: KICK_GEOM.L + 900, y: KIT_FLOOR_Y, z: -450 },
    lift: 150,
    faces: { x: -1, y: 0, z: 0 },
    note: 'In FRONT of the side mic, across the kit: no null reaches it. Its spill is set by distance, level and how much the mic needs to be turned up.',
    prov: { kind: 'illustrative', reason: 'a typical stage layout (M01’s position); no source gives it' },
  },
];
