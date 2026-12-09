/**
 * FIGURE V2 — THE BOOM OPERATOR, DRAWN (wave 4 of D78, builder "FrontAndBoom",
 * 2026-11-24; the grip: boomGrip.ts). A cast member (cast.ts 'operator.boom')
 * with both arms up on the pole: the body drawn with its arms off
 * (PersonSideV2 / PersonTopV2 / PersonFrontV2), each arm the approved sleeve
 * (FigureV2Side.Arm: one sleeve from the shoulder through a bent elbow to the
 * cuff) and the approved 3-D hand (heldHands / heldHandV2) closed round the
 * pole — the pole passing THROUGH each fist (the parts behind it, the pole,
 * the parts in front). In the figure's depth order:
 *   side: the far arm (a value step down), the body, the pole, the near arm;
 *   from above: the body, both arms, the pole over the sleeves;
 *   from the front: the body, both arms, the pole coming toward the viewer.
 * `dim` fades the operator as ONE layer (the old drawing's 0.82: the operator
 * is a figure in the background of a talker's lesson).
 */
import { Fragment, type ReactNode } from 'react';
import { ColorMatrix, Group, LinearGradient, Paint, Path, PathOp, Skia, vec } from '@shopify/react-native-skia';
import type { PlayerPose } from '../players/playerPose.ts';
import { FigureScale, levelOf, useFigureScale } from './detail';
import { Arm, FAR_DIM, FAR_SKIN_DIM, type Torso } from './FigureV2Side';
import { ArmLite } from './lite';
import { armPaths, type SkPath } from './paths.ts';
import { armPlan, type ArmPlan } from './sidePlan.ts';
import { inPoly, type Pt } from './geom.ts';
import { placeGrip, type V3 } from './heldHands.ts';
import { HeldHand, gripSilhouette } from './heldHandV2';
import { BoomFist, fistSilhouette } from './boomFist';
import { PersonSideV2, PersonTopV2, personPlan } from './personV2';
import { personTopPlan } from './topPerson.ts';
import { topPaths } from './FigureV2Top';
import { sidePaths } from './paths.ts';
import { FigureLook, useLook } from './look';
import { POLE_HAND_CUFF, PoleHandFront, poleHandOutline, poleHandToPage } from './poleHandFront';
import { POLE_HAND_BACK_CUFF, PoleHandBack, poleHandBackOutline, poleHandBackToPage } from './poleHandBack';
import { END_TURN, POLE_END_GRIP, POLE_HAND_END_CUFF, POLE_END_TILT, PoleHandEnd, poleHandEndAxisOnPage, poleHandEndOutline, poleHandEndToPage } from './poleHandEnd';
import { POLE_END_BACK_FORE, POLE_END_BACK_GRIP, POLE_HAND_END_BACK_CUFF, PoleHandEndBack, poleHandEndBackAxisOnPage, poleHandEndBackOutline, poleHandEndBackToPage } from './poleHandEndBack';
import { END_LITTLE_TURN, POLE_END_LITTLE_GRIP, POLE_HAND_END_LITTLE_CUFF, PoleHandEndLittle, poleHandEndLittleAxisOnPage, poleHandEndLittleOutline, poleHandEndLittleToPage } from './poleHandEndLittle';
import { POLE_END_UNDER_FORE, POLE_END_UNDER_GRIP, POLE_HAND_END_UNDER_CUFF, PoleHandEndUnder, poleHandEndUnderAxisOnPage, poleHandEndUnderOutline, poleHandEndUnderToPage } from './poleHandEndUnder';
import { POLE_END_LITTLE_BACK_FORE, POLE_END_LITTLE_BACK_GRIP, POLE_HAND_END_LITTLE_BACK_CUFF, PoleHandEndLittleBack, poleHandEndLittleBackAxisOnPage, poleHandEndLittleBackOutline, poleHandEndLittleBackToPage } from './poleHandEndLittleBack';
import { POLE_HAND_TOP_CUFF, PoleHandTop, poleHandTopOutline, poleHandTopToPage } from './poleHandTop';
import { POLE_HAND_TOP_UNDER_CUFF, PoleHandTopUnder, TOP_UNDER_FORE_FROM_AXIS, poleHandTopUnderAxisOnPage, poleHandTopUnderForeOnPage, poleHandTopUnderOutline, poleHandTopUnderToPage } from './poleHandTopUnder';
import { POLE_HAND_TOP_UNDER_LOW_CUFF, PoleHandTopUnderLow, TOP_UNDER_LOW_FORE_FROM_AXIS, poleHandTopUnderLowAxisOnPage, poleHandTopUnderLowForeOnPage, poleHandTopUnderLowOutline, poleHandTopUnderLowToPage } from './poleHandTopUnderLow';
import { Blur } from './detail';
import { across } from './paint';
import type { CastMember } from './cast';
import { BOOM_ARM, POLE_R, boomArms, boomHand, boomHandFace, operatorFrame, type BoomArm3, type BoomHandPlan, type ElbowLean, type OperatorFrame } from './boomGrip.ts';
import { PersonFrontV2, frontPaths, personFrontPlan } from './FigureV2Front';
import { FRONT_STANDING } from './frontPlan.ts';

const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
const sub = (a: V3, b: V3): V3 => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const add = (a: V3, b: V3): V3 => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const mul = (a: V3, k: number): V3 => v3(a.x * k, a.y * k, a.z * k);
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));

const dimLayer = (k: number) => (
  <Paint>
    <ColorMatrix matrix={[k, 0, 0, 0, 0, 0, k, 0, 0, 0, 0, 0, k, 0, 0, 0, 0, 0, 1, 0]} />
  </Paint>
);

/** A boom rig: the operator's poses (side and from above, the old drawing's — the body's joints below the
 *  shoulders), the lesson's own hand points on the pole (the middle of each fist), the pole's drawn ends,
 *  which arm takes the rear hand. */
export type BoomRig = {
  side: PlayerPose;
  top: PlayerPose;
  front: V3;
  rear: V3;
  /** The pole as drawn here (its ends, world): from the mic's tail, or the front hand, to its rear end. */
  pole: { a: V3; b: V3 };
  rearArm: 'L' | 'R';
  /** Where the elbows go (optional; default 'forward'): 'beside' for the hands above the head. */
  elbows?: ElbowLean;
  /** (FrontBoom3, optional) from the side the FAR arm takes the rear hand (a stance behind the pole's end). */
  sideRearFar?: boolean;
  /** (2026-11-25, optional) the hands the owner ruled must SUPPORT the pole from below when it is held overhead
   *  (OVERHEAD_UNDERHAND 'ruledHandOnly'): B10 post-event's left hand. */
  ruledUnderhand?: readonly ('L' | 'R')[];
  /** (2026-11-25, optional) a hold that is NOT an overhead hold although a fist rises above a shoulder (B11's perimeter
   *  boom, angled down to the coach): no hand of it ever takes the underhand roll. */
  notOverhead?: boolean;
};

/**
 * THE UNDERHAND OVERHEAD HOLD (owner 2026-11-24, B10 post-event overhead, left hand: "it curls ontop of the pole and not
 * cradeling it from below"). A boom held over the head is SUPPORTED: the pole rests in the palm, the palm up under it,
 * the fingers closing up and over its top, the thumb up the other side, the wrist below the pole, the forearm arriving
 * from below. Only the hand's roll about the pole changes (boomGrip BoomArm3.under): every grip point, the pole, the mic
 * and the arm's joints stay. A hand is in the overhead zone while its fist is UNDERHAND_ABOVE mm above its shoulder (a
 * hand that carried the underhand roll keeps it down to UNDERHAND_HOLD mm lower: no flip at the edge while dragging).
 *   'ruledHandOnly' (default): only the hands a rig names (rig.ruledUnderhand — B10's left hand);
 *   'allOverhead': every hand on an overhead pole (B10's right, B04's close shot, F09 — the owner to choose; the study
 *   page shows each of those hands as now beside underhand).
 */
export const OVERHEAD_UNDERHAND: 'ruledHandOnly' | 'allOverhead' = 'ruledHandOnly';
export const UNDERHAND_ABOVE = 80;
export const UNDERHAND_HOLD = 40;
/** Whether each arm (in boomArms' order, L then R) holds underhand: the overhead zone, the rule, the hold. */
export function underhandOf(rig: BoomRig, arms: readonly BoomArm3[], mode: 'ruledHandOnly' | 'allOverhead' | 'none' = OVERHEAD_UNDERHAND, held?: readonly boolean[]): boolean[] {
  return arms.map((a, i) => {
    if (mode === 'none' || rig.notOverhead) return false;
    if (mode === 'ruledHandOnly' && !rig.ruledUnderhand?.includes(a.side)) return false;
    const was = held?.[i];
    const above = was == null ? UNDERHAND_ABOVE : was ? UNDERHAND_ABOVE - UNDERHAND_HOLD : UNDERHAND_ABOVE + UNDERHAND_HOLD;
    return a.fist.y < a.shoulder.y - above;
  });
}

export type BoomView = 'side' | 'top' | 'front';

type ViewSpec = { proj: (p: V3) => Pt; toward: V3 };

/** The operator's frame and shoulders (world) from the rig's poses. */
export function rigFrame(rig: BoomRig, who: CastMember): { o: OperatorFrame; shoulders: { L: V3; R: V3 } } {
  const neck = v3(rig.side.neck.u, rig.side.neck.v, rig.top.neck.v);
  const f = rigFacing(rig);
  const o = operatorFrame(neck, v3(Math.cos(f), 0, Math.sin(f)));
  const k = who.body?.shoulder ?? 1;
  // (the shoulders a little lifted with the arms overhead, as the old drawing had them)
  const base = add(neck, v3(0, 30, 0));
  return { o, shoulders: { R: add(base, mul(o.R, 168 * (0.6 + 0.4 * k))), L: add(base, mul(o.R, -168 * (0.6 + 0.4 * k))) } };
}

/**
 * THE OPERATOR TURNS TO THE POLE (FrontBoom2, review 2026-11-24: "the forearms cross in an X" from the front; "an arm
 * crosses the face" from the side). An overhead boom is held in an H: the pole runs ACROSS the operator, the hands a
 * little more than shoulder-width apart, each arm on its own side. So the operator stands turned to the pole (a
 * drawing default: their stance, never the pole, the mic or a hand point): from their old facing, turned the least
 * that puts the front hand at least SPREAD mm out to the side AWAY from the side view's viewer (their right while they
 * face −x) and the rear hand toward the viewer — the near arm on the rear hand, up and back clear of the face; the far
 * arm reaching forward behind the head. Held low, the old facing.
 */
const SPREAD = 260;
const facingCache = new WeakMap<BoomRig, number>();
export function rigFacing(rig: BoomRig): number {
  const hit = facingCache.get(rig);
  if (hit != null) return hit;
  const f0 = rig.top.facing ?? 0;
  const neckY = rig.side.neck.v;
  let out = f0;
  if (rig.front.y < neckY - 80) {
    const d = v3(rig.front.x - rig.rear.x, 0, rig.front.z - rig.rear.z);
    // (the far side in the side view: −z; the operator's right R = (−sin f, 0, cos f))
    const sep = (f: number) => {
      const R = v3(-Math.sin(f), 0, Math.cos(f));
      const far = R.z < 0 ? 1 : -1;
      return far * dot(d, R);
    };
    if (sep(f0) < SPREAD) {
      let best = f0;
      let bestS = sep(f0);
      for (let k = 1; k <= 80; k++)
        for (const s of [1, -1]) {
          const f = f0 + (s * k * Math.PI) / 180;
          const v = sep(f);
          if (v >= SPREAD && bestS < SPREAD) {
            best = f;
            bestS = v;
          } else if (bestS < SPREAD && v > bestS) {
            best = f;
            bestS = v;
          }
        }
      out = best;
    }
  }
  facingCache.set(rig, out);
  return out;
}
/** The rig's top pose turned to the pole (rigFacing). */
const topTurned = new WeakMap<BoomRig, PlayerPose>();
export function rigTop(rig: BoomRig): PlayerPose {
  const hit = topTurned.get(rig);
  if (hit) return hit;
  const f = rigFacing(rig);
  const out = f === (rig.top.facing ?? 0) ? rig.top : { ...rig.top, facing: f };
  topTurned.set(rig, out);
  return out;
}

/** A view's projection: side (u = x, v = y), from above (u = x, v = z), from the front (the operator facing
 *  the viewer: their right on the viewer's left, placed on the front figure's own neck). */
export function viewOf(view: BoomView, o: OperatorFrame): ViewSpec {
  if (view === 'side') return { proj: (p) => ({ u: p.x, v: p.y }), toward: v3(0, 0, 1) };
  if (view === 'top') return { proj: (p) => ({ u: p.x, v: p.z }), toward: v3(0, -1, 0) };
  return {
    proj: (p) => ({ u: FRONT_STANDING.neck.u - dot(sub(p, o.neck), o.R), v: FRONT_STANDING.neck.v + (p.y - o.neck.y) }),
    toward: o.F,
  };
}

/** One arm and its hand for a view: the sleeve (armPlan) from the drawn shoulder through the elbow to the
 *  wrist, the hand on the pole, its wrist's skin starting at the cuff's opening. */
export type BoomArmPlan = { hand: BoomHandPlan; arm: ArmPlan; far: boolean; /** +1: the pole's mic end comes toward the viewer at this hand; −1 away */ toViewer: 1 | -1; /** (FrontBoom5, front) which approved palm-side picture the hand is */ approved?: string };

export function boomArmPlan(o: OperatorFrame, a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean, /** (FrontBoom5) the front view: each hand the approved mic hand, palm side (approvedFrontArm) */ approved = false): BoomArmPlan {
  if (approved && a.fist.y < a.shoulder.y) return POLE_FRONT_HANDS ? (a.under ? poleFrontUnderArm(o, a, poleDir, vs, shoulder2, far) : poleFrontArm(a, poleDir, vs, shoulder2, far)) : approvedFrontArm(a, poleDir, vs, shoulder2, far);
  const h0 = boomHand(o, a, poleDir, vs.toward, vs.proj);
  const fore = unit(sub(h0.wrist3, a.elbow));
  const arm = armPlan(shoulder2, vs.proj(a.elbow), vs.proj(sub(h0.wrist3, mul(fore, 4))), null, h0.away, null, 0, null, false, { one: true });
  const { e, out } = arm.opening;
  const hand = boomHand(o, a, poleDir, vs.toward, vs.proj, { u: e.c.u + out.u * 2, v: e.c.v + out.v * 2 });
  return { hand, arm, far, toViewer: dot(poleDir, vs.toward) >= 0 ? 1 : -1 };
}

/**
 * THE APPROVED MIC HAND, PALM SIDE (FrontBoom5, owner 2026-11-24 on the front view's hands: "this does not pass").
 * The approved picture on /michand — "B03 · the shared omni … the palm side (the four fingers across the handle, the
 * thumb over the index)" — is a right hand closed round a cylinder seen from the palm side, the forearm leaving it
 * nearly square to the cylinder: exactly an overhead boom hand seen from the front. So the front view draws THAT
 * hand: the same call the study page makes (heldHands.placeGrip with the approved grip frame, seen from the side, the
 * approved painter heldHandV2), the pole's radius for the handle's; the picture turned rigidly on the page so the
 * handle's line lies along the pole and the forearm comes up from below; the operator's LEFT hand its mirror image.
 * The wrist is straight: the sleeve's forearm is laid along the hand's own forearm line (the drawn elbow moved round
 * the wrist to it, the forearm's drawn length kept), and the cuff closes round the wrist as on the approved page.
 */
export type ApprovedPalm = { id: string; plane: 'side' | 'top'; fr: { f: V3; h: V3; d: V3 } };
/**
 * The approved palm-side pictures (/michand side, /michandtop from above), each heldStudy's heldGeo(id).fr seen as that
 * page sees it (the test checks every number against heldStudy). f the forearm toward the fist, h the handle, d the
 * back of the hand. The first is the one the owner named (B03 · the shared omni); the others are the same approved hand
 * and painter with the forearm meeting the handle at another angle, taken only where the rig's forearm needs it (a
 * straight wrist, never a bend the approved pages do not have).
 */
export const APPROVED_PALMS: ApprovedPalm[] = [
  {
    id: 'b3.shared',
    plane: 'side',
    fr: {
      f: { x: -0.9337807732112859, y: 0.28901050325078204, z: 0.21101278774439858 },
      h: { x: -8.659560562354914e-18, y: -0.9899494936611664, z: 0.1414213562373092 },
      d: { x: -0.2583928212692433, y: -0.13661867734072947, z: -0.9563307413851081 },
    },
  },
  {
    id: 'b3.repOwn',
    plane: 'side',
    fr: {
      f: { x: -0.5135789666201961, y: -0.8242065587886233, z: 0.2385795328504676 },
      h: { x: 0.9396926207859084, y: -0.3420201433256686, z: 1.1507915602278503e-16 },
      d: { x: -0.08329399963548004, y: -0.22884838317454334, z: -0.9698920182902435 },
    },
  },
  {
    id: 'b3.handoffOmni',
    plane: 'top',
    fr: {
      f: { x: -0.7338828978937745, y: -0.0507486580599968, z: 0.6773776390494044 },
      h: { x: -0.90630778703665, y: -0.4226182617406995, z: 0 },
      d: { x: -0.39373794120897315, y: 0.8443737397898287, z: -0.3633227507407952 },
    },
  },
  {
    id: 'b10.hand',
    plane: 'top',
    fr: {
      f: { x: 0.5279288709971418, y: -0.33840277934616564, z: 0.7789574225196612 },
      h: { x: -0.9396926207859084, y: -0.34202014332566866, z: 0 },
      d: { x: -0.28806972976824224, y: 0.7914650777666407, z: 0.5390722228673049 },
    },
  },
];
/** The approved pages' own projections and view directions (heldStudy proj / TOWARD). */
const PLANE = {
  side: { proj: (p: V3): Pt => ({ u: p.x, v: p.y }), toward: { x: 0, y: 0, z: 1 } },
  top: { proj: (p: V3): Pt => ({ u: p.x, v: p.z }), toward: { x: 0, y: -1, z: 0 } },
} as const;
/** (degrees) how much nearer the rig's forearm another approved picture must bring the forearm to be taken over the
 *  one the owner named. */
const NAMED_BIAS = 12;
/** How far back from the hand's wrist the sleeve's mouth sits (mm): just under the wrist, so the hand's own wrist runs
 *  into the cuff with no air between (16 left a gap on the right hand). */
const APPROVED_CUFF_BACK = 4;
function approvedFrontArm(a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean): BoomArmPlan {
  const F2 = vs.proj(a.fist);
  const E2 = vs.proj(a.elbow);
  const pd = unit2(sub2(vs.proj(add(a.fist, poleDir)), F2));
  const m = a.side === 'L' ? -1 : 1;
  const up = unit2(sub2(F2, E2));
  const turn = (q: Pt, c: number, s: number) => P2(q.u * c - q.v * s, q.u * s + q.v * c);
  // (of the approved pictures and the two turns of each that lay the handle along the pole, the one whose forearm
  // comes up nearest the rig's own forearm — the owner's named picture first unless another is NAMED_BIAS° nearer)
  let best = { A: APPROVED_PALMS[0], c: 1, s: 0, cost: Infinity };
  APPROVED_PALMS.forEach((A, k) => {
    const pr = PLANE[A.plane].proj;
    const h2 = pr(A.fr.h);
    const f2 = pr(A.fr.f);
    const ha = unit2(P2(m * h2.u, h2.v));
    const fa = unit2(P2(m * f2.u, f2.v));
    for (const t of [pd, mul2(pd, -1)]) {
      const th = Math.atan2(t.v, t.u) - Math.atan2(ha.v, ha.u);
      const c = Math.cos(th);
      const s = Math.sin(th);
      const cost = (Math.acos(Math.max(-1, Math.min(1, dot2(turn(fa, c, s), up)))) * 180) / Math.PI + (k === 0 ? 0 : NAMED_BIAS);
      if (cost < best.cost) best = { A, c, s, cost };
    }
  });
  const A = best.A;
  const pr = PLANE[A.plane].proj;
  // (the approved picture's own page — the fist at the origin — mirrored for a left hand, turned, and set on the fist)
  const page = (p: V3): Pt => {
    const q0 = pr(p);
    const q = turn(P2(m * q0.u, q0.v), best.c, best.s);
    return P2(F2.u + q.u, F2.v + q.v);
  };
  const grip = placeGrip(v3(0, 0, 0), A.fr, PLANE[A.plane].toward, page, POLE_R);
  const fl = Math.hypot(grip.forearm.u, grip.forearm.v) || 1;
  const df = P2(grip.forearm.u / fl, grip.forearm.v / fl);
  const W2 = grip.wrist;
  const L = Math.hypot(E2.u - W2.u, E2.v - W2.v);
  const elbow2 = sub2(W2, mul2(df, L));
  // (the sleeve's mouth set where the approved page's cuff ends: APPROVED_CUFF_BACK short of the hand's wrist, so the
  // hand's own wrist runs into it — never a gap of bare air between the cuff and the hand)
  const plan = (w: Pt) => armPlan(shoulder2, elbow2, w, null, false, null, 0, null, false, { one: true });
  const a0 = plan(W2);
  const off = dot2(sub2(a0.opening.e.c, W2), df);
  const arm = plan(add2(W2, mul2(df, -APPROVED_CUFF_BACK - off)));
  const g = grip.frame;
  const toPage = (l: { u: number; w: number; n: number }) => page(add(mul(g.U, l.u), add(mul(g.W, l.w), mul(g.N, l.n))));
  return { hand: { arm: a, grip, wrist3: a.fist, away: false, endOn: false, toPage, painter: 'held' }, arm, far, toViewer: dot(poleDir, vs.toward) >= 0 ? 1 : -1, approved: A.id };
}

/**
 * THE APPROVED POLE HAND, PALM SIDE (owner 2026-11-24: "Pole hand passes"; poleHandFront.tsx). From the front the
 * overhead hold IS that drawing: a right hand closed on a horizontal pole, the forearm up from below, seen from the
 * palm side; the operator's LEFT hand its mirror image (re-lit: the light stays upper left). Each is turned on the
 * page so its pole axis lies along the rig's pole through the fist, its forearm side toward the elbow. The wrist is
 * straight: the sleeve's forearm is laid along the hand's own forearm line (the drawn elbow moved round the wrist to
 * it, the forearm's drawn length kept), the sleeve's mouth at the drawing's own cuff, the hand's skin ending there.
 * Only the front view; the side and top views keep their hands.
 */
export const POLE_FRONT_HANDS = true;
function poleFrontArm(a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean): BoomArmPlan {
  // (the approved mic hand's plan still made: its grip is the hand's frame the rest of the figure reads)
  const base = approvedFrontArm(a, poleDir, vs, shoulder2, far);
  const F2 = vs.proj(a.fist);
  const E2 = vs.proj(a.elbow);
  const pd = unit2(sub2(vs.proj(add(a.fist, poleDir)), F2));
  let rot = Math.atan2(pd.v, pd.u);
  // (the drawing's +y — toward its wrist — on the elbow's side)
  if (dot2(P2(-Math.sin(rot), Math.cos(rot)), sub2(E2, F2)) < 0) rot += Math.PI;
  const mirror = a.side === 'L';
  const at = { x: F2.u, y: F2.v, rot, mirror };
  const toPage = poleHandToPage({ ...at, s: 1 });
  const W2 = toPage(POLE_HAND_CUFF);
  // (the forearm's direction, elbow → wrist: the drawing's −y on the page)
  const df = P2(Math.sin(rot), -Math.cos(rot));
  const L = Math.hypot(E2.u - W2.u, E2.v - W2.v);
  const elbow2 = sub2(W2, mul2(df, L));
  const plan = (w: Pt) => armPlan(shoulder2, elbow2, w, null, false, null, 0, null, false, { one: true });
  const a0 = plan(W2);
  const offs = dot2(sub2(a0.opening.e.c, W2), df);
  // (the sleeve's mouth on the drawing's cuff rim, a little over the wrist's end)
  const arm = plan(add2(W2, mul2(df, POLE_FRONT_CUFF_IN - offs)));
  return { ...base, arm, hand: { ...base.hand, painter: 'poleFront', poleFront: at } };
}
/** How far the sleeve's mouth sits past the drawing's cuff rim toward the hand (mm). */
const POLE_FRONT_CUFF_IN = 2;

/**
 * (2026-11-25) AN UNDERHAND HAND FROM THE FRONT (BoomArm3.under — B10's left hand): its palm is turned up under the pole,
 * so the front camera sees the BACK of the hand, not the palm-side picture. It takes the approved back-of-hand drawing
 * (poleHandBack.tsx) placed by the front view's own rule (as poleFrontArm: its pole axis along the pole through the fist,
 * its wrist toward the elbow, the wrist straight) where the 3-D hand shows its back to the camera and its thumb lies on
 * the drawing's thumb side; else the palm-side picture stays and says why (frontFace).
 */
function poleFrontUnderArm(o: OperatorFrame, a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean): BoomArmPlan {
  const palm = poleFrontArm(a, poleDir, vs, shoulder2, far);
  const at = palm.hand.poleFront!;
  const face = boomHandFace(o, a, poleDir, vs.toward);
  const F2 = vs.proj(a.fist);
  const T2 = sub2(vs.proj(add(a.fist, face.thumb)), F2);
  // (the back drawing's thumb on its −x side; mirrored for a left hand)
  const sgn = -(at.mirror ? -1 : 1);
  const thumbOk = sgn * (Math.cos(at.rot) * T2.u + Math.sin(at.rot) * T2.v) > 0;
  const why = face.face !== 'back' ? 'the palm side is toward the front camera' : !thumbOk ? 'the thumb is on the other side of the fist from the back drawing' : undefined;
  if (why) return { ...palm, hand: { ...palm.hand, frontFace: { drawing: 'palm', why } } };
  const W2 = poleHandBackToPage({ ...at, s: 1 })(POLE_HAND_BACK_CUFF);
  const df = P2(Math.sin(at.rot), -Math.cos(at.rot));
  const E2 = vs.proj(a.elbow);
  const L = Math.hypot(E2.u - W2.u, E2.v - W2.v);
  const elbow2 = sub2(W2, mul2(df, L));
  const plan = (w: Pt) => armPlan(shoulder2, elbow2, w, null, false, null, 0, null, false, { one: true });
  const a0 = plan(W2);
  const offs = dot2(sub2(a0.opening.e.c, W2), df);
  const arm = plan(add2(W2, mul2(df, POLE_FRONT_CUFF_IN - offs)));
  const { poleFront: _pf, ...rest } = palm.hand;
  void _pf;
  return { ...palm, arm, hand: { ...rest, painter: 'poleBack', poleBack: at, frontFace: { drawing: 'back' } } };
}

/**
 * THE APPROVED POLE HANDS FROM THE SIDE (2026-11-24, "Boom side": the view the boom lessons draw — B04, B10, B11, F09).
 * The operator stands in profile, the pole across the picture. Which face of each hand the camera sees is read from the
 * rig's own 3-D hand (boomGrip.boomHandFace: the back of the hand square to the forearm and the pole, turned out to the
 * arm's side): its BACK toward the camera → the approved back-of-hand drawing (poleHandBack.tsx); away → the approved
 * palm-side drawing (poleHandFront.tsx). The operator's LEFT hand is the mirror image (re-lit). Each is turned on the
 * page so its pole axis lies along the rig's pole through the middle of the fist (the lesson's grip point), its wrist
 * toward the elbow; the wrist straight: the sleeve's forearm laid along the drawing's own forearm line (the drawn elbow
 * moved round the wrist to it, the forearm's drawn length kept), the sleeve's mouth on the drawing's cuff rim, the
 * hand's skin ending there. The drawings are never squashed or skewed: a hand turned more than SIDE_TURN_MAX from
 * square takes the nearer of the two drawings and is reported (sideFace.turn).
 *
 * WHERE NEITHER DRAWING CAN BE PLACED (SIDE_FIT_GUARD). The drawing's forearm is square to its pole. Where the rig's
 * forearm and pole on the page are far from square (a pole seen steeply, or held low with the forearms coming from
 * behind), a straight wrist puts the drawn elbow where no arm reaches: the upper arm longer on the page than it is
 * (BOOM_ARM.upper), or, overhead, the elbow up beside or above the hand. The drawn elbow may come in along the forearm's
 * line (a forearm turned toward or away from the camera is shorter on the page: down to SIDE_FORE_MIN of its drawn
 * length); if no such elbow is in reach, that HAND keeps its old drawing and says why (sideFace.fits false, drawing
 * 'old') — another drawing of the hand is needed there. (2026-11-24: one look per HAND — each hand an approved drawing
 * or its old one, never a blend; the per-figure rule is gone.) Off: every hand forced onto its flat drawing.
 * POLE_SIDE_HANDS off: the old side hands (boomFist) everywhere.
 */
export const POLE_SIDE_HANDS = true;
/** (degrees) past this the drawing no longer matches the hand's real turn (the study page and the tests report it). */
export const SIDE_TURN_MAX = 30;
/** A hand whose straight-wrist arm cannot be reached keeps its old drawing (see above). */
export const SIDE_FIT_GUARD = true;
/** The shortest the drawn forearm may get (a share of its projected length) when its elbow comes in to be reached. */
const SIDE_FORE_MIN = 0.6;
/** How much longer than its real length the upper arm may look on the page. 2026-11-24 (the owner's rule, relayed: "upper
 *  arm length on the page never longer than its real length"): none — a projection is never longer. (It was 1.15: B04's
 *  far arm behind the head took 1.11 — that hand now keeps its old drawing.) */
export const SIDE_UPPER_SLACK = 1.0;
export type SideFit = { fits: boolean; why?: string };

/**
 * THE STRAIGHT WRIST (shared by every approved drawing placed on a figure): the sleeve's forearm lies on the drawing's own
 * forearm line through its cuff W2 (df: elbow → wrist, unit, on the page); the drawn elbow on that line at the forearm's
 * projected length (from the rig's elbow) if the upper arm reaches it, else the longest that does, down to SIDE_FORE_MIN
 * of it; the sleeve's mouth on the drawing's cuff rim. `fit` says whether such an elbow exists (overhead: and lies below
 * the hand). The forearm is one straight line from the elbow to the wrist; the upper arm never longer on the page than
 * BOOM_ARM.upper × SIDE_UPPER_SLACK.
 */
function straightArm(W2: Pt, df: Pt, E2: Pt, shoulder2: Pt, overhead: boolean, foreMin = SIDE_FORE_MIN): { arm: ArmPlan; fit: SideFit } {
  const L = Math.hypot(E2.u - W2.u, E2.v - W2.v);
  const S = shoulder2;
  const upperMax = BOOM_ARM.upper * SIDE_UPPER_SLACK;
  const reach = (t: number) => Math.hypot(W2.u - df.u * t - S.u, W2.v - df.v * t - S.v) <= upperMax;
  let t = L;
  if (!reach(t)) {
    t = -1;
    for (let k = L; k >= L * foreMin; k -= 2)
      if (reach(k)) {
        t = k;
        break;
      }
  }
  const elbow2 = sub2(W2, mul2(df, t > 0 ? t : L));
  // (overhead: the elbow below the hand, never up beside or above it)
  const fit: SideFit = t < 0 ? { fits: false, why: `the upper arm would be ${Math.round(Math.hypot(elbow2.u - S.u, elbow2.v - S.v))} mm on the page (it is ${BOOM_ARM.upper})` } : overhead && elbow2.v < W2.v + 40 ? { fits: false, why: 'the elbow would be up beside or above the hand' } : { fits: true };
  const plan = (w: Pt) => armPlan(shoulder2, elbow2, w, null, false, null, 0, null, false, { one: true });
  const a0 = plan(W2);
  const offs = dot2(sub2(a0.opening.e.c, W2), df);
  const arm = plan(add2(W2, mul2(df, POLE_FRONT_CUFF_IN - offs)));
  return { arm, fit };
}

/**
 * THE END-ON HAND FROM THE SIDE (2026-11-24, "hand number four": poleHandEnd.tsx, approved). On the side view the real
 * fists are turned 54–86° from the two flat drawings: the camera sees them nearly along the pole. The end-on drawing is
 * that view from the fist's THUMB / INDEX end (the pole about 25° off the line of sight, its near part coming out of
 * the fist in front of the hand, leaning toward the wrist's side; the palm's mound just in view). A hand takes it where
 *   • the real hand is turned more than SIDE_END_TURN from the flat drawings, and
 *   • the camera is within 45° of the pole's line at that fist's thumb end (SIDE_END_AXIS), and
 *   • placed with its pole axis along the scene's pole (its near part toward the camera's side of the pole) and its
 *     grip on the lesson's grip point, the drawing's forearm comes within SIDE_END_LEAN_MAX of the rig's forearm — the
 *     drawing is never turned against its own pole: where the real pole leans the other way through the hand (the
 *     camera tilted toward the BACK of the hand, a view not drawn), it is not used — and the straight wrist reaches.
 * (2026-11-24, hands five and six, approved) THE THREE END-ON DRAWINGS, in the order a hand takes them (END_ORDER):
 *   'end'       poleHandEnd — from the thumb / index end, the camera a little toward the PALM (forearm 45° clockwise on
 *               the page from the pole's near part, for a right hand);
 *   'endBack'   poleHandEndBack — from the thumb / index end, the camera a little toward the BACK of the hand (forearm
 *               135° counter-clockwise from the near part): where the pole "leans the other way" through the hand;
 *   'endLittle' poleHandEndLittle — from the LITTLE-FINGER end (forearm 45° counter-clockwise from the near part).
 * Each only where the camera is at its end of the fist (SIDE_END_AXIS), its forearm within SIDE_END_LEAN_MAX of the
 * arm's and the straight wrist reachable with the upper arm never longer than real — the same tests for all three; a
 * left hand the re-lit mirror image. The two thumb-end drawings lie 180° apart round the pole, so at most one of them
 * fits. From the little-finger end a hand that the flat drawing also fits keeps the flat one unless the end-on drawing
 * fits it better (littleBeats: the two misfits, each the view's error plus how far the drawn forearm swings off the
 * arm's on the page, both in degrees).
 */
export const SIDE_END_HANDS = true;
/** (degrees) a hand turned more than this from the flat drawings is a candidate for the end-on drawing. */
export const SIDE_END_TURN = 45;
/** The camera within 45° of the pole's line at the fist's thumb end — or, for 'endLittle', its little-finger end (cos 45°). */
export const SIDE_END_AXIS = Math.SQRT1_2;
/** (degrees) the most the end-on drawing's forearm may be off the rig's forearm on the page. */
export const SIDE_END_LEAN_MAX = 40;
/** A hand seen from its little-finger end keeps the flat drawing where that fits (false: its old hand). */
export const SIDE_FLAT_LITTLE_END = true;
/** (degrees) a flat drawing only on a hand turned at most this far from it: past it the camera sees the fist nearly
 *  end-on and a flat drawing would fake the view (the old hand is kept, and listed). */
export const SIDE_FLAT_TURN_MAX = 70;
/** The near part of the pole drawn by the end-on hand inside its own outline (mm along the pole; the rest is the scene's). */
const END_NEAR = 240;

export type SideDrawing = 'back' | 'palm' | 'end' | 'endBack' | 'endLittle' | 'endLittleBack' | 'endUnder' | 'old';
export type EndDrawing = 'end' | 'endBack' | 'endLittle' | 'endLittleBack' | 'endUnder';
/** The end-on drawings in the order a hand takes them (2026-11-25: + poleHandEndLittleBack, approved — the little-finger
 *  end, the camera toward the BACK of the hand. poleHandEndLittleFore is NOT approved and is never chosen). */
export const END_ORDER: readonly EndDrawing[] = ['end', 'endBack', 'endLittle', 'endLittleBack', 'endUnder'];
type EndArt = {
  toPage: (o: { x: number; y: number; s: number; rot?: number; mirror?: boolean }) => (q: Pt) => Pt;
  axisOnPage: (o: { rot?: number; mirror?: boolean }) => Pt;
  /** the middle of the fist on the pole (the lesson's grip point goes here), the cuff's rim, the forearm (fist → elbow,
   *  unit), each in the drawing's own frame */
  grip: Pt;
  cuff: Pt;
  fore: Pt;
  /** which end of the fist the camera must be at */
  at: 'thumb' | 'little';
  /** (2026-11-25) a drawing of the UNDERHAND hold: only for a hand holding underhand (BoomArm3.under), and taken only
   *  after every other approved drawing (flat included) — the order the owner's brief gives for that hand */
  under?: boolean;
};
/** Each end-on drawing through its own exports (the art untouched). */
export const END_ART: Record<EndDrawing, EndArt> = {
  end: { toPage: poleHandEndToPage, axisOnPage: poleHandEndAxisOnPage, grip: POLE_END_GRIP, cuff: POLE_HAND_END_CUFF, fore: { u: Math.cos(END_TURN), v: Math.sin(END_TURN) }, at: 'thumb' },
  endBack: { toPage: poleHandEndBackToPage, axisOnPage: poleHandEndBackAxisOnPage, grip: POLE_END_BACK_GRIP, cuff: POLE_HAND_END_BACK_CUFF, fore: POLE_END_BACK_FORE, at: 'thumb' },
  // (its hand frame's −x toward the forearm, turned END_LITTLE_TURN)
  endLittle: { toPage: poleHandEndLittleToPage, axisOnPage: poleHandEndLittleAxisOnPage, grip: POLE_END_LITTLE_GRIP, cuff: POLE_HAND_END_LITTLE_CUFF, fore: { u: -Math.cos(END_LITTLE_TURN), v: -Math.sin(END_LITTLE_TURN) }, at: 'little' },
  endLittleBack: { toPage: poleHandEndLittleBackToPage, axisOnPage: poleHandEndLittleBackAxisOnPage, grip: POLE_END_LITTLE_BACK_GRIP, cuff: POLE_HAND_END_LITTLE_BACK_CUFF, fore: POLE_END_LITTLE_BACK_FORE, at: 'little' },
  // (2026-11-25, approved: "ok hand and fixed thumb approved") the lower hand cradling an overhead pole from below
  endUnder: { toPage: poleHandEndUnderToPage, axisOnPage: poleHandEndUnderAxisOnPage, grip: POLE_END_UNDER_GRIP, cuff: POLE_HAND_END_UNDER_CUFF, fore: POLE_END_UNDER_FORE, at: 'thumb', under: true },
};
const END_PAINTER = { end: 'poleEnd', endBack: 'poleEndBack', endLittle: 'poleEndLittle', endLittleBack: 'poleEndLittleBack', endUnder: 'poleEndUnder' } as const;
/** (degrees) the camera's angle off the pole each end-on drawing is drawn for (all three: 25°). */
const END_AXIS_DEG = (POLE_END_TILT * 180) / Math.PI;
/** (degrees) how badly a drawing fits a hand: the view's error (a flat drawing: how far the hand is turned from it; an
 *  end-on one: the camera's angle off the pole against the drawing's 25°) plus how far the drawn forearm lies off the
 *  arm's on the page. */
export const littleMisfit = (viewErr: number, lean: number) => viewErr + lean;
/**
 * A DRAWING KEPT WHILE IT FITS (B10, 2026-11-24: "the hands flip between old and new while dragging"). A scene whose rig
 * moves with a drag passes the drawing each hand carried last (`prefer`): that drawing is kept while it can still be
 * placed with a little more room (SIDE_HOLD), and another takes over only where it fits with a little less — so a hand
 * changes its drawing once where its view really changes, never back and forth at the edge. Without `prefer` (every
 * static rig) the limits are as written above.
 */
const SIDE_HOLD = { turn: 5, lean: 5, fore: 0.05 } as const;
function poleSideArm(o: OperatorFrame, a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean, prefer?: SideDrawing, /** the pole as drawn (its ends): the real near stretch past a fist */ poleEnds?: { a: V3; b: V3 }): { plan: BoomArmPlan; fit: SideFit; drawing: SideDrawing } {
  // (the 3-D grip still made: its frame is the one the rest of the figure reads)
  const base = boomArmPlan(o, a, poleDir, vs, shoulder2, far);
  const face = boomHandFace(o, a, poleDir, vs.toward);
  // (the limits for a drawing: looser for the one kept, stricter for one that would take over)
  const flatKept = prefer != null && prefer === face.face;
  const room = (kept: boolean) => (prefer == null ? 0 : kept ? 1 : -1);
  const rFlat = room(flatKept);
  const thumbEnd = dot(face.thumb, unit(vs.toward));
  const F2 = vs.proj(a.fist);
  const E2 = vs.proj(a.elbow);
  const overhead = a.fist.y < a.shoulder.y - 80;
  const mirror = a.side === 'L';
  const deg = (x: number) => (Math.acos(Math.max(-1, Math.min(1, x))) * 180) / Math.PI;
  const re = unit2(sub2(E2, F2));
  // ── the flat drawing (back of the hand, or the palm side) ──
  const pd = unit2(sub2(vs.proj(add(a.fist, poleDir)), F2));
  let rot = Math.atan2(pd.v, pd.u);
  // (the drawing's +y — toward its wrist — on the elbow's side)
  if (dot2(P2(-Math.sin(rot), Math.cos(rot)), sub2(E2, F2)) < 0) rot += Math.PI;
  const at = { x: F2.u, y: F2.v, rot, mirror };
  const backSide = face.face === 'back';
  const toPage = (backSide ? poleHandBackToPage : poleHandToPage)({ ...at, s: 1 });
  const W2 = toPage(backSide ? POLE_HAND_BACK_CUFF : POLE_HAND_CUFF);
  // (the forearm's direction, elbow → wrist: the drawing's −y on the page)
  const flat = straightArm(W2, P2(Math.sin(rot), -Math.cos(rot)), E2, shoulder2, overhead, SIDE_FORE_MIN - rFlat * SIDE_HOLD.fore);
  // (the flat drawing's forearm, fist → elbow: its +y on the page)
  const flatLean = deg(dot2(P2(-Math.sin(rot), Math.cos(rot)), re));
  // ── the end-on drawings (END_ORDER): each where the camera is at its end of the fist ──
  // (the camera's angle off the pole's line, and its error against the drawings' own 25°)
  const camOff = deg(Math.abs(thumbEnd));
  const axisOff = Math.abs(camOff - END_AXIS_DEG);
  // (the pole's near part — toward the camera — along each drawing's own near axis)
  const near = dot(poleDir, vs.toward) >= 0 ? poleDir : mul(poleDir, -1);
  const n2 = unit2(sub2(vs.proj(add(a.fist, near)), F2));
  // (the pole's REAL near stretch past the drawing's origin — 40 mm toward the camera from the grip: where the drawn
  // pole ends on the camera's side; a hand at the pole's end draws no pole that is not there)
  const nearStub = () => {
    if (!poleEnds) return END_NEAR;
    const t = Math.max(dot(sub(poleEnds.a, a.fist), near), dot(sub(poleEnds.b, a.fist), near));
    return Math.max(0, Math.min(END_NEAR, t - 40));
  };
  type EndTry = { drawing: EndDrawing; arm: ArmPlan | null; fit: SideFit; at: { x: number; y: number; rot: number; mirror: boolean } | null; lean: number };
  const tryEnd = (k: EndDrawing): EndTry => {
    const A = END_ART[k];
    const r = room(prefer === k);
    if (A.under && !a.under) return { drawing: k, arm: null, at: null, lean: NaN, fit: { fits: false, why: 'a drawing of the underhand hold (this hand holds overhand)' } };
    if (face.turn <= SIDE_END_TURN - r * SIDE_HOLD.turn) return { drawing: k, arm: null, at: null, lean: NaN, fit: { fits: false, why: `the hand is turned only ${Math.round(face.turn)}° from the flat drawings` } };
    const atEnd = A.at === 'thumb' ? thumbEnd >= SIDE_END_AXIS : thumbEnd <= -SIDE_END_AXIS;
    if (!atEnd) return { drawing: k, arm: null, at: null, lean: NaN, fit: { fits: false, why: `the camera is not along the pole at the ${A.at === 'thumb' ? 'thumb' : 'little-finger'} end (${Math.round(camOff)}° off it at the ${thumbEnd >= 0 ? 'thumb' : 'little-finger'} end)` } };
    const ax = A.axisOnPage({ rot: 0, mirror });
    const er = Math.atan2(n2.v, n2.u) - Math.atan2(ax.v, ax.u);
    const g = A.toPage({ x: 0, y: 0, s: 1, rot: er, mirror })(A.grip);
    const eat = { x: F2.u - g.u, y: F2.v - g.v, rot: er, mirror };
    const eTo = A.toPage({ ...eat, s: 1 });
    const W = eTo(A.cuff);
    // (the drawing's forearm on the page, fist → elbow)
    const o0 = eTo(P2(0, 0));
    const fe = unit2(sub2(eTo(P2(A.fore.u * 100, A.fore.v * 100)), o0));
    const lean = deg(dot2(fe, re));
    const sa = straightArm(W, mul2(fe, -1), E2, shoulder2, overhead, SIDE_FORE_MIN - r * SIDE_HOLD.fore);
    const fit: SideFit = lean > SIDE_END_LEAN_MAX + r * SIDE_HOLD.lean ? { fits: false, why: `its forearm would be ${Math.round(lean)}° off the arm's (the pole leans the other way through this hand)` } : sa.fit;
    return { drawing: k, arm: sa.arm, fit, at: eat, lean };
  };
  const ends = SIDE_END_HANDS ? END_ORDER.map(tryEnd) : [];
  const tried = ends.map((e) => ({ drawing: e.drawing, lean: e.lean, axisOff, fits: e.fit.fits, why: e.fit.why }));
  const info = { face: face.face, turn: face.turn, foreSquare: face.foreSquare, thumbEnd, tried, flatLean, palmUp: face.palmUp, under: !!a.under };
  const littleEnd = face.turn > SIDE_END_TURN && thumbEnd <= -SIDE_END_AXIS;
  const flatTurnOk = face.turn <= SIDE_FLAT_TURN_MAX + rFlat * SIDE_HOLD.turn;
  const flatOk = flat.fit.fits && flatTurnOk && (SIDE_FLAT_LITTLE_END || !littleEnd);
  const flatPlan = (): { plan: BoomArmPlan; fit: SideFit; drawing: SideDrawing } => {
    const sideFace = { ...info, fits: flat.fit.fits, why: flat.fit.why, drawing: (backSide ? 'back' : 'palm') as 'back' | 'palm' };
    const hand: BoomHandPlan = backSide ? { ...base.hand, painter: 'poleBack', poleBack: at, sideFace } : { ...base.hand, painter: 'poleFront', poleFront: at, sideFace };
    return { plan: { ...base, arm: flat.arm, hand }, fit: flat.fit, drawing: backSide ? 'back' : 'palm' };
  };
  const endPlan = (e: EndTry): { plan: BoomArmPlan; fit: SideFit; drawing: SideDrawing } => {
    const sideFace = { ...info, fits: true, drawing: e.drawing };
    const painter = END_PAINTER[e.drawing];
    const where =
      e.drawing === 'end'
        ? { poleEnd: e.at! }
        : e.drawing === 'endBack'
          ? { poleEndBack: e.at! }
          : e.drawing === 'endLittle'
            ? { poleEndLittle: e.at! }
            : e.drawing === 'endLittleBack'
              ? { poleEndLittleBack: { ...e.at!, near: nearStub() } }
              : { poleEndUnder: { ...e.at!, near: nearStub() } };
    return { plan: { ...base, arm: e.arm!, hand: { ...base.hand, painter, ...where, sideFace } }, fit: e.fit, drawing: e.drawing };
  };
  // (from the little-finger end, where the flat drawing fits too: the end-on drawing only where it fits better)
  const littleBeats = (e: EndTry) => !flatOk || littleMisfit(axisOff, e.lean) < littleMisfit(face.turn, flatLean);
  const usable = (e: EndTry) => e.fit.fits && (END_ART[e.drawing].at !== 'little' || littleBeats(e));
  // (a drawing this hand carried is kept while it still fits, with its looser limits)
  const kept = ends.find((e) => e.drawing === prefer);
  if (kept && usable(kept)) return endPlan(kept);
  if (flatKept && flatOk) return flatPlan();
  // (else the end-on drawings in their order, where the camera sees that view; then the flat one; then — an underhand
  // hand only — the underhand drawing)
  for (const e of ends) if (!END_ART[e.drawing].under && usable(e)) return endPlan(e);
  if (flatOk || !SIDE_FIT_GUARD) return flatPlan();
  for (const e of ends) if (END_ART[e.drawing].under && usable(e)) return endPlan(e);
  // ── none can be placed: the old hand, saying why ──
  const endWhy = ends.map((e) => `${e.drawing}: ${e.fit.why}`).join('; ');
  const why = [endWhy ? `end-on — ${endWhy}` : null, !flat.fit.fits ? `flat: ${flat.fit.why}` : !flatTurnOk ? `flat: the hand is turned ${Math.round(face.turn)}° from it (past ${SIDE_FLAT_TURN_MAX}°: seen nearly end-on)` : 'flat: kept off the little-finger end'].filter(Boolean).join('; ');
  const fit: SideFit = { fits: false, why };
  return { plan: { ...base, hand: { ...base.hand, sideFace: { ...info, fits: false, why, drawing: 'old' } } }, fit, drawing: 'old' };
}

/**
 * THE APPROVED POLE HAND FROM ABOVE (2026-11-24, "Boom top": poleHandTop.tsx, approved — a right hand round a pole held
 * overhead, palm forward, seen from directly above: the backs of the four fingers over the pole, the knuckle row on the
 * operator's side, the thumb's base under the pole, the forearm rising toward the camera under the hand). The boom
 * operators' views from above (B04, B10, B11, F09) take it for each hand on the pole; the LEFT hand its mirror image,
 * re-lit. Placed with its pole axis along the rig's pole through the middle of the fist (the lesson's grip point), the
 * cuff (the drawing's +y) on the elbow's side; the wrist straight (straightArm), the sleeve's mouth on its cuff rim.
 * A hand keeps its old drawing (and says why: topFace) where the camera does not see that view — the back of the
 * fingers not toward the camera (a pole held low, palms up), the forearm not rising toward the camera (TOP_FORE_UP_MIN),
 * the thumb on the other side of the fist from the drawing's — or where the straight wrist cannot be reached.
 * The body from above (the approved shoulder oval) is unchanged. POLE_TOP_HANDS off: the old hands from above.
 */
export const POLE_TOP_HANDS = true;
/** How much the forearm must rise toward the camera (the share of its length) for the top drawing's view. */
export const TOP_FORE_UP_MIN = 0.15;
/**
 * THE APPROVED UNDERHAND HAND FROM ABOVE (2026-11-25, poleHandTopUnder.tsx, approved — a right hand supporting the pole
 * from below seen from directly above: the palm up under the pole, the fingers up its far side and over its top, the
 * thumb up the near side, the forearm rising toward the camera from below; the left hand its mirror image, re-lit).
 * A hand in the underhand hold (BoomArm3.under: OVERHEAD_UNDERHAND — by default only B10's left hand) takes it from
 * above where the camera sees that view: the rig's forearm (fist → elbow) on the page lies within TOP_UNDER_TOL of the
 * drawing's own +98° (left hand −98°) from the pole's THUMB end, and the forearm rises toward the camera
 * (TOP_FORE_UP_MIN), and the straight wrist reaches. Placed with its pole axis along the rig's pole toward the thumb
 * through the middle of the fist (the lesson's grip point), the sleeve's mouth on its cuff rim. Else the hand keeps what
 * it had (poleHandTop, or its old hand). Read 2026-11-25: B10 start 0.3° off, raised 2°, the drag grid ≤ 19°; dragged
 * below the mouth 56° (the camera at the little-finger end): not this drawing.
 * A rig that moves with a drag (B10) keeps the drawing a hand carried while it is within TOP_UNDER_TOL + TOP_UNDER_HOLD,
 * and takes it over only within TOP_UNDER_TOL − TOP_UNDER_HOLD: one change where the view really changes, no flicker.
 *
 * (2026-11-25, approved) THE SECOND UNDERHAND DRAWING FROM ABOVE: poleHandTopUnderLow.tsx — the same hold with the mic
 * dragged BELOW THE MOUTH (the fist on its little-finger edge, the pole out of the fist over the wrist, the forearm
 * leaving from under it), its forearm ±150° from the pole's thumb end. An underhand hand whose forearm lies past
 * TOP_UNDER_SPLIT (±140°: in the gap between the poses the owner passed with poleHandTopUnder, up to ±138°, and the
 * below-the-mouth poses from ±143°) takes the low drawing first, else poleHandTopUnder first; each within its own fit
 * (TOP_UNDER_TOL, TOP_UNDER_LOW_TOL), the other tried where the first does not fit. A drawing a moving rig carried is
 * kept until the forearm is TOP_UNDER_PICK_HOLD past the line (the change going down at ±142°, coming back at ±138°).
 * (Coordinator 2026-11-25: every pose already passed keeps its drawing — the line is not the midpoint ±124°.) Placed as
 * poleHandTopUnder is (its pole axis along the rig's pole toward the thumb, its grip on the fist, turned only: never
 * scaled or sheared; the left hand mirrored and re-lit by the drawing's own option). Read 2026-11-25: B10 dragged below
 * the mouth −154.5° (4.5° off ±150°); B10's real poses fall at −95° … −138° and −143° … −157° (none between).
 * Where neither fits, the hand keeps what it had (poleHandTop, or its old hand).
 */
export const TOP_UNDER_HANDS = true;
/** (degrees) the most the rig's forearm on the page may be off the underhand drawing's ±98°. */
export const TOP_UNDER_TOL = 40;
/** (degrees) the hold's room either side of TOP_UNDER_TOL (a drawing kept: looser; one taking over: stricter). */
export const TOP_UNDER_HOLD = 5;
/** (degrees) the most the rig's forearm on the page may be off the LOW underhand drawing's ±150° (it serves the forearm
 *  from ±120° round to ±180°: past that the forearm would run back along under the pole; TOP_UNDER_HOLD either side). */
export const TOP_UNDER_LOW_TOL = 30;
/** (degrees, the forearm from the pole's thumb end) the line between the two underhand drawings: past it the low one. */
export const TOP_UNDER_SPLIT = 140;
/** (degrees) the hold either side of TOP_UNDER_SPLIT: a drawing a moving rig carried is kept until the forearm is this far
 *  past the line. */
export const TOP_UNDER_PICK_HOLD = 2;
/**
 * Which underhand drawing is tried first: the low one where the forearm lies past TOP_UNDER_SPLIT (± TOP_UNDER_PICK_HOLD
 * for the drawing carried). Read from the two angle errors (`off` to ±98°, `lowOff` to ±150°): between the drawings'
 * angles off − lowOff = 2·a − 248 for a forearm at ±a°, and stays 52 past ±150° — so the line ±140° is off − lowOff = 32.
 */
export function topUnderLowFirst(off: number, lowOff: number, prefer?: TopDrawing): boolean {
  const u = (TOP_UNDER_FORE_FROM_AXIS * 180) / Math.PI;
  const l = (TOP_UNDER_LOW_FORE_FROM_AXIS * 180) / Math.PI;
  const split = TOP_UNDER_SPLIT + (prefer === 'topUnder' ? TOP_UNDER_PICK_HOLD : prefer === 'topUnderLow' ? -TOP_UNDER_PICK_HOLD : 0);
  return off - lowOff > 2 * split - (u + l);
}
/** Which drawing a hand carries from above. */
export type TopDrawing = 'top' | 'topUnder' | 'topUnderLow' | 'old';
const foldDeg = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
/** (from above) the rig's forearm (fist → elbow) on the page, in degrees from the pole's THUMB end (y down: + clockwise),
 *  the underhand drawing's own (+98°, mirrored −98°), and how far apart they are; the LOW underhand drawing's own (+150°,
 *  mirrored −150°) and how far from it. */
export function topUnderAngle(o: OperatorFrame, a: BoomArm3, poleDir: V3, vs: ViewSpec): { measured: number; drawn: number; off: number; lowDrawn: number; lowOff: number; thumbDir: V3 } {
  const face = boomHandFace(o, a, poleDir, vs.toward);
  const F2 = vs.proj(a.fist);
  const thumbDir = dot(face.thumb, poleDir) >= 0 ? poleDir : mul(poleDir, -1);
  const t2 = unit2(sub2(vs.proj(add(a.fist, thumbDir)), F2));
  const re = unit2(sub2(vs.proj(a.elbow), F2));
  const measured = (Math.atan2(t2.u * re.v - t2.v * re.u, dot2(t2, re)) * 180) / Math.PI;
  const sgn = a.side === 'L' ? -1 : 1;
  const drawn = (sgn * TOP_UNDER_FORE_FROM_AXIS * 180) / Math.PI;
  const lowDrawn = (sgn * TOP_UNDER_LOW_FORE_FROM_AXIS * 180) / Math.PI;
  return { measured, drawn, off: Math.abs(foldDeg(measured - drawn)), lowDrawn, lowOff: Math.abs(foldDeg(measured - lowDrawn)), thumbDir };
}
/** The two underhand drawings from above, as poleTopArm places them. */
const TOP_UNDER_ART = {
  topUnder: { painter: 'poleTopUnder', name: "the underhand drawing's", tol: TOP_UNDER_TOL, axisOnPage: poleHandTopUnderAxisOnPage, toPage: poleHandTopUnderToPage, foreOnPage: poleHandTopUnderForeOnPage, cuff: POLE_HAND_TOP_UNDER_CUFF },
  topUnderLow: { painter: 'poleTopUnderLow', name: "the low underhand drawing's", tol: TOP_UNDER_LOW_TOL, axisOnPage: poleHandTopUnderLowAxisOnPage, toPage: poleHandTopUnderLowToPage, foreOnPage: poleHandTopUnderLowForeOnPage, cuff: POLE_HAND_TOP_UNDER_LOW_CUFF },
} as const;
function poleTopArm(o: OperatorFrame, a: BoomArm3, poleDir: V3, vs: ViewSpec, shoulder2: Pt, far: boolean, prefer?: TopDrawing): { plan: BoomArmPlan; fit: SideFit; drawing: TopDrawing } {
  const base = boomArmPlan(o, a, poleDir, vs, shoulder2, far);
  const face = boomHandFace(o, a, poleDir, vs.toward);
  const F2 = vs.proj(a.fist);
  const E2 = vs.proj(a.elbow);
  const mirrorU = a.side === 'L';
  const upU = dot(unit(sub(a.fist, a.elbow)), unit(vs.toward));
  // ── an underhand hand: the approved underhand drawing from above for its side of ±TOP_UNDER_SPLIT, where it fits ──
  let under: { underOff?: number; lowOff?: number; underWhy?: string } = {};
  if (TOP_UNDER_HANDS && a.under) {
    const A = topUnderAngle(o, a, poleDir, vs);
    const offOf = { topUnder: A.off, topUnderLow: A.lowOff };
    // (the low drawing first past ±TOP_UNDER_SPLIT; the one a moving rig carried kept within TOP_UNDER_PICK_HOLD of it)
    const order: ('topUnder' | 'topUnderLow')[] = topUnderLowFirst(A.off, A.lowOff, prefer) ? ['topUnderLow', 'topUnder'] : ['topUnder', 'topUnderLow'];
    const whys: string[] = [];
    for (const k of order) {
      const D = TOP_UNDER_ART[k];
      const tol = D.tol + (prefer == null ? 0 : prefer === k ? TOP_UNDER_HOLD : -TOP_UNDER_HOLD);
      if (offOf[k] > tol) {
        whys.push(`its forearm is ${Math.round(offOf[k])}° off ${D.name} (past ${tol}°)`);
        continue;
      }
      if (upU < TOP_FORE_UP_MIN) {
        whys.push(`the forearm does not rise toward the camera (${upU.toFixed(2)})`);
        break;
      }
      // (the drawing's pole axis — toward its thumb — along the rig's pole toward the thumb; its grip on the fist)
      const t2 = unit2(sub2(vs.proj(add(a.fist, A.thumbDir)), F2));
      const ax0 = D.axisOnPage({ rot: 0, mirror: mirrorU });
      const rotU = Math.atan2(t2.v, t2.u) - Math.atan2(ax0.v, ax0.u);
      const uat = { x: F2.u, y: F2.v, rot: rotU, mirror: mirrorU };
      const W = D.toPage({ ...uat, s: 1 })(D.cuff);
      // (the drawing's own forearm line, elbow → wrist, through its cuff: the sleeve's forearm one straight line on it)
      const fe = D.foreOnPage({ rot: rotU, mirror: mirrorU });
      const sa = straightArm(W, mul2(fe, -1), E2, shoulder2, false);
      if (sa.fit.fits) {
        const topFace = { fits: true, drawing: k, underOff: A.off, lowOff: A.lowOff };
        const where = k === 'topUnder' ? { poleTopUnder: uat } : { poleTopUnderLow: uat };
        return { plan: { ...base, arm: sa.arm, hand: { ...base.hand, painter: D.painter, ...where, topFace } }, fit: sa.fit, drawing: k };
      }
      whys.push(`${D.name.replace(/'s$/, '')}: ${sa.fit.why}`);
    }
    under = { underOff: A.off, lowOff: A.lowOff, underWhy: whys.join('; ') };
  }
  const pd = unit2(sub2(vs.proj(add(a.fist, poleDir)), F2));
  let rot = Math.atan2(pd.v, pd.u);
  // (the drawing's +y — toward its cuff and the operator — on the elbow's side)
  if (dot2(P2(-Math.sin(rot), Math.cos(rot)), sub2(E2, F2)) < 0) rot += Math.PI;
  const mirror = a.side === 'L';
  const at = { x: F2.u, y: F2.v, rot, mirror };
  const toPage = poleHandTopToPage({ ...at, s: 1 });
  // (the drawing's thumb is on its −x side; the rig's 3-D hand's thumb on the page)
  const T2 = sub2(toPage(P2(-40, 0)), F2);
  const t2 = sub2(vs.proj(add(a.fist, face.thumb)), F2);
  const up = dot(unit(sub(a.fist, a.elbow)), unit(vs.toward));
  const W2 = toPage(POLE_HAND_TOP_CUFF);
  const sa = straightArm(W2, P2(Math.sin(rot), -Math.cos(rot)), E2, shoulder2, false);
  const fit: SideFit =
    // (2026-11-25: an UNDERHAND hand from above shows its fingers closed up and over the pole's top — the picture the
    // top drawing is; its palm under the pole faces up only past them)
    face.face !== 'back' && !a.under ? { fits: false, why: 'the palm side is toward the camera (the drawing shows the backs of the fingers)' } : up < TOP_FORE_UP_MIN ? { fits: false, why: `the forearm does not rise toward the camera (${up.toFixed(2)})` } : dot2(T2, t2) <= 0 ? { fits: false, why: 'the thumb is on the other side of the fist from the drawing' } : sa.fit;
  if (!fit.fits) return { plan: { ...base, hand: { ...base.hand, topFace: { ...fit, drawing: 'old', ...under } } }, fit, drawing: 'old' };
  return { plan: { ...base, arm: sa.arm, hand: { ...base.hand, painter: 'poleTop', poleTop: at, topFace: { ...fit, drawing: 'top', ...under } } }, fit, drawing: 'top' };
}

/** The pole: a dark metal tube (≈ 30 mm), its lit edge. */
function PoleSeg({ a, b, proj, cap = 'round', endAt }: { a: V3; b: V3; proj: (p: V3) => Pt; cap?: 'round' | 'butt'; /** (the piece coming out of a fist toward the viewer) its start drawn as the pole's round section seen at this
 *  slant — the pole going INTO the fist, never a square-cut end */ endAt?: { dir: V3; toward: V3 } }) {
  const pB = Skia.PathBuilder.Make();
  const A = proj(a);
  const B = proj(b);
  pB.moveTo(A.u, A.v);
  pB.lineTo(B.u, B.v);
  const p = pB.build();
  // (the pole's round section at `a`, as the view sees it: across the pole its full width, along it foreshortened)
  const end = (r: number) => {
    if (!endAt) return null;
    const L = Math.hypot(B.u - A.u, B.v - A.v) || 1;
    const k = Math.abs(dot(endAt.dir, endAt.toward));
    const e = Skia.PathBuilder.Make();
    e.addOval(Skia.XYWHRect(-r, -r * Math.max(0.08, k), 2 * r, 2 * r * Math.max(0.08, k)), false, 1);
    const ang = (Math.atan2(B.v - A.v, B.u - A.u) * 180) / Math.PI;
    return { e: e.build(), t: [{ translateX: A.u }, { translateY: A.v }, { rotate: ((ang + 90) * Math.PI) / 180 }] as const, L };
  };
  const e1 = end(15.5);
  const e2 = end(13.5);
  // (the pole's 30 mm section: a dark rim, the tube, its lit edge)
  return (
    <Group>
      {e1 ? (
        <Group transform={[...e1.t]}>
          <Path path={e1.e} color="#0b0c0f" />
        </Group>
      ) : null}
      <Path path={p} style="stroke" strokeWidth={31} strokeCap={cap} color="#0b0c0f" />
      {e2 ? (
        <Group transform={[...e2.t]}>
          <Path path={e2.e} color="#3a3d45" />
        </Group>
      ) : null}
      <Path path={p} style="stroke" strokeWidth={27} strokeCap={cap} color="#3a3d45" />
      <Group transform={[{ translateX: -1.5 }, { translateY: -2 }]}>
        <Path path={p} style="stroke" strokeWidth={6} strokeCap={cap} color="#d4d8e0" opacity={0.45} />
      </Group>
    </Group>
  );
}
/** Which painter draws a hand on the pole: 'held' the approved mic hand's (heldHandV2), 'fist' boomFist's forms. */
const BOOM_HAND_PAINTER = 'fist' as 'held' | 'fist';
/** (FrontBoom3) a pole seen steeply is hidden inside the closed fist (entering at one edge, leaving at the other); the
 *  piece coming out over the hand toward the viewer read as a pole END laid on a lump — off. */
const NEAR_PIECE = false;
/** (FrontBoom3) from the front: cut a raised sleeve's root below the shoulder (off: the shirt's own shoulder cap then
 *  stood out alone); instead the raised arm's root sits ON the shoulder cap (FRONT_ROOT_SHIFT), covering it. */
const FRONT_ROOT_CUT = true;
/** From the front, where a raised arm's sleeve starts: from the drawn shoulder point, out (mm) and down (mm) — the
 *  middle of the shirt's shoulder cap (the deltoid), so the raised sleeve covers it and grows out of it. */
const FRONT_ROOT_SHIFT = { out: -16, down: 60 };
/** (FrontBoom4, owner 2026-11-24: "pants are extra wide on front view") the body from the front with both arms
 *  raised: the trousers' top follows the hips (nothing hangs beside them to cover the standing figure's wide tops). */
const FRONT_OPTS = { armsUp: true } as const;
/** A pole hand's whole outline (the pole drawn whole outside it). */
export const handSil = (hp: BoomHandPlan): SkPath =>
  hp.painter === 'poleFront' && hp.poleFront
    ? poleHandOutline({ ...hp.poleFront, s: 1, sleeve: false })
    : hp.painter === 'poleBack' && hp.poleBack
      ? poleHandBackOutline({ ...hp.poleBack, s: 1, sleeve: false })
      : hp.painter === 'poleEnd' && hp.poleEnd
        ? poleHandEndOutline({ ...hp.poleEnd, s: 1, sleeve: false })
        : hp.painter === 'poleEndBack' && hp.poleEndBack
          ? poleHandEndBackOutline({ ...hp.poleEndBack, s: 1, sleeve: false })
          : hp.painter === 'poleEndLittle' && hp.poleEndLittle
            ? poleHandEndLittleOutline({ ...hp.poleEndLittle, s: 1, sleeve: false })
            : hp.painter === 'poleEndLittleBack' && hp.poleEndLittleBack
              ? poleHandEndLittleBackOutline({ ...hp.poleEndLittleBack, s: 1, sleeve: false })
              : hp.painter === 'poleEndUnder' && hp.poleEndUnder
                ? poleHandEndUnderOutline({ ...hp.poleEndUnder, s: 1, sleeve: false })
                : hp.painter === 'poleTop' && hp.poleTop
          ? poleHandTopOutline({ ...hp.poleTop, s: 1, sleeve: false })
          : hp.painter === 'poleTopUnder' && hp.poleTopUnder
          ? poleHandTopUnderOutline({ ...hp.poleTopUnder, s: 1, sleeve: false })
          : hp.painter === 'poleTopUnderLow' && hp.poleTopUnderLow
          ? poleHandTopUnderLowOutline({ ...hp.poleTopUnderLow, s: 1, sleeve: false })
          : BOOM_HAND_PAINTER === 'held' || hp.painter === 'held'
            ? gripSilhouette(hp.grip)
            : fistSilhouette(hp.grip, hp.toPage);
/** Half the fist's width along the pole (the little finger's edge to the index's and the thumb's), mm. */
const HAND_HALF = 38;

/** One arm drawn: the sleeve, the cuff, the hand round the pole (the pole's piece through the fist painted
 *  between the hand's parts behind it and in front of it). */
function BoomArmArt({ ap, torso, poleDir, proj, toward, front = false, frontBody, erase }: { ap: BoomArmPlan; torso: Torso; poleDir: V3; proj: (p: V3) => Pt; toward: V3; /** from the front: the raised sleeve's root never hangs below the shoulder outside the body */ front?: boolean; /** (front) the shirt as drawn with the arms raised (its shoulder caps off) */ frontBody?: SkPath; /** (FrontBoom4, front) the sleeve's corner outside the armpit's curve (frontPits), taken off */ erase?: SkPath | null }) {
  const lite = useFigureScale().level === 'lite';
  const P0 = armPaths(ap.arm, (p) => ({ u: p.x, v: p.y, d: p.z }));
  // (FrontBoom4, front, an arm raised: the sleeve's set-in seam would lie as a line across the chest — the sleeve and
  // the shirt are one cloth at the armpit, so no seam is drawn there)
  const P = front && ap.arm.elbow.v < ap.arm.shoulder.v ? { ...P0, armhole: Skia.Path.Make() } : P0;
  const hand = <BoomHandArt ap={ap} poleDir={poleDir} proj={proj} toward={toward} />;
  const root = shoulderRoot(ap.arm, torso);
  // (FrontBoom3, review 2026-11-24: "each upper arm ends in a square corner beside the torso instead of growing out of
  // the shoulder") from the front an arm raised overhead rises OUT of the shoulder: the sleeve's root corner that
  // would hang below the shoulder point, outside the shirt, is cut away — the arm's outer edge runs on from the
  // shirt's side at the shoulder, its inner edge from the shoulder's top line.
  if (FRONT_ROOT_CUT && front && ap.arm.elbow.v < ap.arm.shoulder.v) {
    const s = ap.arm.shoulder;
    const belowB = Skia.PathBuilder.Make();
    // (the root's corner outside the shirt, below the armpit: the line slants up toward the arm's outer side, so
    // the sleeve's outer edge runs into the shirt's side at the armpit)
    const out = ap.arm.elbow.u < s.u ? -1 : 1;
    belowB.moveTo(s.u - out * 40, s.v + 45);
    belowB.lineTo(s.u + out * 200, s.v - 115);
    belowB.lineTo(s.u + out * 260, s.v + 600);
    belowB.lineTo(s.u - out * 60, s.v + 600);
    belowB.close();
    const below = belowB.build();
    const cut = Skia.Path.MakeFromOp(below, frontBody ?? torso.body, PathOp.Difference) ?? below;
    root.behindOff = Skia.Path.MakeFromOp(root.behindOff, cut, PathOp.Union) ?? root.behindOff;
  }
  // (FrontBoom3: B10 from above, "both hands on the pole") an upper arm seen nearly end-on (raised toward the viewer
  // from above) has no direction on the page: the shoulder line's cut would take the forearm and the hand with it
  const shortUpper = Math.hypot(ap.arm.elbow.u - ap.arm.shoulder.u, ap.arm.elbow.v - ap.arm.shoulder.v) < 140;
  // (2026-11-24, "Boom top": B11 from above, the left hand's fingers cut off along a straight line) the shoulder line's
  // cut is for the sleeve's round root only: a hand that reaches back past that line (a forearm folded back toward the
  // shoulder, seen from above) is never cut — its own outline is kept out of the cut
  const sil = handSil(ap.hand);
  root.behindOff = Skia.Path.MakeFromOp(root.behindOff, sil, PathOp.Difference) ?? root.behindOff;
  root.clip = Skia.Path.MakeFromOp(root.clip, sil, PathOp.Union) ?? root.clip;
  // (2026-11-25, the underhand hand from above: B10's left fist lies over her shoulders, inside the sleeve root's fade —
  // the fade took the thumb's mound off and showed the shirt through it. The hand itself is never faded: its outline is
  // kept out of the fade. Only this drawing, so no other hand's picture changes. The same for the low underhand drawing.)
  const fadeOver = ap.hand.painter === 'poleTopUnder' || ap.hand.painter === 'poleTopUnderLow' ? Skia.Path.MakeFromOp(torso.body, sil, PathOp.Difference) ?? torso.body : torso.body;
  if (lite) {
    const clip = shortUpper ? undefined : erase ? Skia.Path.MakeFromOp(root.clip, erase, PathOp.Difference) ?? root.clip : root.clip;
    return (
      <Group layer={ap.far ? dimLayer(FAR_DIM) : undefined} clip={clip}>
        <ArmLite a={ap.arm} P={P} stick={hand} />
      </Group>
    );
  }
  return (
    <Group layer={<Paint />}>
      <Arm a={ap.arm} P={P} t={torso} stick={hand} cloth={ap.far ? dimLayer(FAR_DIM) : undefined} skin={ap.far ? dimLayer(FAR_SKIN_DIM) : undefined} />
      {/* off the body, behind the shoulder line: nothing of the sleeve's round root */}
      {shortUpper ? null : <Path path={root.behindOff} color="black" blendMode="dstOut" />}
      {/* over the body: the sleeve's root fades into the shirt over its first few cm */}
      <Group clip={fadeOver}>
        <Path path={root.plane} blendMode="dstOut">
          <LinearGradient start={vec(root.from.u, root.from.v)} end={vec(root.to.u, root.to.v)} colors={['black', 'rgba(0,0,0,0)']} />
        </Path>
      </Group>
      {erase ? <Path path={erase} color="black" blendMode="dstOut" /> : null}
    </Group>
  );
}

/** One hand round the pole (the pole's piece inside the fist between the parts behind it and in front of it). */
function BoomHandArt({ ap, poleDir, proj, toward: vsToward }: { ap: BoomArmPlan; poleDir: V3; proj: (p: V3) => Pt; toward: V3 }) {
  const lite = useFigureScale().level === 'lite';
  const f = ap.hand.arm.fist;
  const sil = handSil(ap.hand);
  // (FrontBoom2, review 2026-11-24: "the pole drawn ACROSS the hand's front") the pole THROUGH the fist, in depth
  // along the pole itself: inside the hand's own outline, only the piece within the fist's width lies between the
  // parts behind it and the parts in front of it; the piece beyond the fist's NEAR end (toward the viewer) comes
  // out of the fist over the hand; the piece beyond its far end lies behind the whole hand (not drawn over it).
  // Outside the hand's outline the pole is the one drawn whole.
  const s = ap.toViewer;
  // (FrontBoom3, review 2026-11-24: "the pole drawn ACROSS the hand's front") only a pole seen nearly END-ON comes out
  // of the fist over the hand; a pole lying across the view passes through the fist: inside the hand's outline the
  // whole pole lies between the parts behind it and the parts in front of it (the fingers that wrap it, the back of
  // the hand), and comes out at the fist's two edges, never laid over the hand.
  const endOn = BOOM_HAND_PAINTER === 'fist' && Math.abs(dot(poleDir, vsToward)) > 0.6;
  const steep = Math.abs(dot(poleDir, vsToward)) > 0.5;
  const seg = (
    <Group clip={sil}>
      <PoleSeg a={add(f, mul(poleDir, (endOn ? -HAND_HALF : -900) * s))} b={add(f, mul(poleDir, (endOn ? HAND_HALF : 900) * s))} proj={proj} cap="butt" />
    </Group>
  );
  const nearPiece = endOn && NEAR_PIECE ? (
    <Group clip={sil}>
      <PoleSeg a={add(f, mul(poleDir, HAND_HALF * s))} b={add(f, mul(poleDir, 900 * s))} proj={proj} cap="butt" endAt={{ dir: poleDir, toward: vsToward }} />
    </Group>
  ) : null;
  const pf = ap.hand.poleFront;
  if (ap.hand.painter === 'poleFront' && pf)
    // (the approved pole hand, palm side: its body behind the pole, the pole's piece inside its outline painted as the
    // scene's pole, the four fingers and the thumb in front; the skin ending at the sleeve's mouth)
    return <PoleHandFront x={pf.x} y={pf.y} s={1} rot={pf.rot} mirror={pf.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, 70]} />;
  const pb = ap.hand.poleBack;
  if (ap.hand.painter === 'poleBack' && pb)
    // (the approved pole hand from its back: the pole behind the whole hand — the scene's pole outside its outline,
    // the hand's soft shadow on it — the fingers going over the pole)
    return <PoleHandBack x={pb.x} y={pb.y} s={1} rot={pb.rot} mirror={pb.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, 70]} />;
  const pe = ap.hand.poleEnd;
  if (ap.hand.painter === 'poleEnd' && pe)
    // (the approved end-on hand: the fingers behind, the hand's body, the index, the thumb, then the pole's near part
    // coming out of the fist toward the viewer — painted as the scene's pole, only inside the hand's outline)
    return <PoleHandEnd x={pe.x} y={pe.y} s={1} rot={pe.rot} mirror={pe.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, END_NEAR]} />;
  const pk = ap.hand.poleEndBack;
  if (ap.hand.painter === 'poleEndBack' && pk)
    // (the approved end-on hand from the thumb end, the camera toward the back of the hand: the fingers behind, the
    // hand's body, the index, the thumb, then the pole's near part out of the fist toward the viewer — the scene's pole)
    return <PoleHandEndBack x={pk.x} y={pk.y} s={1} rot={pk.rot} mirror={pk.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, END_NEAR]} />;
  const pl = ap.hand.poleEndLittle;
  if (ap.hand.painter === 'poleEndLittle' && pl)
    // (the approved end-on hand from the little-finger end: the fingers behind, the hand's body and heel, the little
    // finger, then the pole's near part out of the fist toward the viewer — the scene's pole)
    return <PoleHandEndLittle x={pl.x} y={pl.y} s={1} rot={pl.rot} mirror={pl.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, END_NEAR]} />;
  const plb = ap.hand.poleEndLittleBack;
  if (ap.hand.painter === 'poleEndLittleBack' && plb)
    // (the approved end-on hand from the little-finger end, the camera toward the back of the hand: the fingers behind,
    // the back and side of the hand, the little finger, then the pole's near part — the scene's pole, on its own axis,
    // only as far as the drawn pole really runs toward the viewer)
    return <PoleHandEndLittleBack x={plb.x} y={plb.y} s={1} rot={plb.rot} mirror={plb.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, plb.near]} />;
  const pu = ap.hand.poleEndUnder;
  if (ap.hand.painter === 'poleEndUnder' && pu)
    // (the approved underhand hand cradling the pole from below, from the thumb end: the fingers behind, the hand's body
    // under the pole, the index, the thumb up the near side and over the top, then the pole's near part — the scene's
    // pole, only as far as the drawn pole really runs toward the viewer)
    return <PoleHandEndUnder x={pu.x} y={pu.y} s={1} rot={pu.rot} mirror={pu.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, pu.near]} />;
  const pt = ap.hand.poleTop;
  if (ap.hand.painter === 'poleTop' && pt)
    // (the approved hand from above: the hand's body under the pole, the pole's piece inside the hand as the scene's
    // pole, the fingers over it)
    return <PoleHandTop x={pt.x} y={pt.y} s={1} rot={pt.rot} mirror={pt.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, 70]} />;
  const ptu = ap.hand.poleTopUnder;
  if (ap.hand.painter === 'poleTopUnder' && ptu)
    // (2026-11-25, the approved underhand hand from above: the hand's body under the pole, the pole's piece inside the
    // hand as the scene's pole, the fingers and the thumb over it)
    return <PoleHandTopUnder x={ptu.x} y={ptu.y} s={1} rot={ptu.rot} mirror={ptu.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-70, 70]} />;
  const ptl = ap.hand.poleTopUnderLow;
  if (ap.hand.painter === 'poleTopUnderLow' && ptl)
    // (2026-11-25, the approved low underhand hand from above, the mic dragged below the mouth: the hand's body — the
    // wrist and the forearm's skin to the cuff — under the pole, the thumb, then the pole's piece as the scene's pole over
    // the wrist and the palm (inside the hand's outline: the pole runs on over the wrist, so it is drawn from 150 mm toward
    // the little-finger end), the fingers over it)
    return <PoleHandTopUnderLow x={ptl.x} y={ptl.y} s={1} rot={ptl.rot} mirror={ptl.mirror} sleeve={false} poleLook="boom" ownScale={false} pole={[-150, 110]} />;
  const hand = ap.hand.painter === 'held' ? (
    // (FrontBoom5, the front view) the approved mic hand, palm side, as /michand draws it: the parts behind the handle,
    // the pole's piece through the hand where the mic's handle was, the parts in front (the four fingers across it,
    // the thumb over the index)
    <HeldHand h={ap.hand.grip} mic={seg} />
  ) : BOOM_HAND_PAINTER === 'held' ? (
    // (FrontBoom3) the APPROVED mic hand's own painter (heldHandV2, unchanged): the parts behind the pole, the pole's
    // piece inside the hand, the parts in front — the fingers told apart by wedge gaps from the tips, the knuckles
    // low swells, one soft line round each layer. Seen end-on the approved grip already puts the pole in front.
    // A pole seen steeply (coming toward the viewer, or going away) lies INSIDE the closed fist: the fist hides it, the
    // pole entering at one edge and leaving at the other (drawn whole outside the hand) — never laid over the hand.
    <Group>
      <HeldHand h={ap.hand.grip} mic={steep ? null : <Group clip={gripSilhouette(ap.hand.grip)}>{seg}</Group>} />
    </Group>
  ) : (
    <Group>
      <BoomFist g={ap.hand.grip} toPage={ap.hand.toPage} pole={seg} />
      {lite ? null : <KnuckleRow hp={ap.hand} />}
      {nearPiece}
    </Group>
  );
  return hand;
}

/**
 * THE SLEEVE GROWS OUT OF THE SHOULDER (coordinator 2026-11-24, B10 post-event at 3x: "the near sleeve meets
 * the shoulder as a separate round ball"). The approved sleeve starts with a round root a little behind the
 * shoulder point — right for a hanging arm, whose root lies inside the shirt. An arm raised to a pole swings
 * that round root out past the shirt's outline, under the armpit or behind the back, where it reads as a cap
 * stuck on, and its round edge shows over the shirt. The arm is drawn only on the arm's side of a line across
 * the shoulder (square to the upper arm, a few mm back from the shoulder point); over the body's own outline
 * the sleeve's root fades into the shirt across its first few cm (the same cloth: no edge, no cap). The
 * sleeve's cloth then flows on from the shirt's shoulder as one form; nothing of the arm itself moves.
 * (Lite, at the lesson's size: the clip alone.)
 */
const ROOT_FADE = 34;
function shoulderRoot(a: ArmPlan, t: Torso): { clip: SkPath; behindOff: SkPath; plane: SkPath; from: Pt; to: Pt } {
  const s = a.shoulder;
  const ux = a.elbow.u - s.u;
  const uy = a.elbow.v - s.v;
  const L = Math.hypot(ux, uy) || 1;
  const du = { u: ux / L, v: uy / L };
  const n = { u: -du.v, v: du.u };
  const back = 6;
  const far = 5000;
  const o = { u: s.u - du.u * back, v: s.v - du.v * back };
  const halfB = Skia.PathBuilder.Make();
  halfB.moveTo(o.u + n.u * far, o.v + n.v * far);
  halfB.lineTo(o.u + n.u * far + du.u * far, o.v + n.v * far + du.v * far);
  halfB.lineTo(o.u - n.u * far + du.u * far, o.v - n.v * far + du.v * far);
  halfB.lineTo(o.u - n.u * far, o.v - n.v * far);
  halfB.close();
  const half = halfB.build();
  const planeB = Skia.PathBuilder.Make();
  planeB.addRect(Skia.XYWHRect(s.u - far, s.v - far, 2 * far, 2 * far));
  const plane = planeB.build();
  const behind = Skia.Path.MakeFromOp(plane, half, PathOp.Difference) ?? Skia.Path.Make();
  return {
    clip: Skia.Path.MakeFromOp(half, t.body, PathOp.Union) ?? half,
    behindOff: Skia.Path.MakeFromOp(behind, t.body, PathOp.Difference) ?? behind,
    plane,
    from: o,
    to: { u: o.u + du.u * ROOT_FADE, v: o.v + du.v * ROOT_FADE },
  };
}

/**
 * THE KNUCKLE ROW where the back of the hand is turned to the viewer (a pole hand seen from its back: the
 * mic hand's approved back view is the reference): four low broad swells of light along the one edge of the
 * hand over the knuckles, the shallow valleys between them — inside the hand's own outline, nothing past it.
 */
function KnuckleRow({ hp }: { hp: BoomHandPlan }) {
  const { MAT } = useLook();
  const v = hp.grip.view.toward;
  if (v.n < 0.15) return null;
  // (FrontBoom2) seen along the pole the knuckle row is edge-on: nothing to show; across it, the fingers are their own
  // forms (boomFist): only the low swells of light over the knuckles, no dark valleys or creases drawn on top
  if (Math.abs(v.w) > 0.55) return null;
  const ks = hp.grip.model.knuckles;
  const sil = fistSilhouette(hp.grip, hp.toPage);
  const swell = Skia.PathBuilder.Make();
  const valley = Skia.PathBuilder.Make();
  ks.forEach((k, i) => {
    const c = hp.toPage({ u: k.c.u - 2, w: k.c.w, n: k.c.n + 6 });
    swell.addOval(Skia.XYWHRect(c.u - 7, c.v - 6, 14, 12), false, 1);
    if (i < ks.length - 1) {
      const n = ks[i + 1];
      const m = hp.toPage({ u: (k.c.u + n.c.u) / 2 - 6, w: (k.c.w + n.c.w) / 2, n: (k.c.n + n.c.n) / 2 + 8 });
      valley.addOval(Skia.XYWHRect(m.u - 2.5, m.v - 5, 5, 10), false, 1);
    }
  });
  // the shallow creases between neighbouring fingers: along their seam, from the most distal stretch the
  // viewer sees (the tips, or the bend where the fingers go round the far edge) back to the knuckles —
  // only the stretches that face the viewer (the seam's side of the pole toward them)
  const v3 = hp.grip.view.toward;
  const fs = hp.grip.model.fingers;
  const tilt = hp.grip.model.tilt;
  const crease = Skia.PathBuilder.Make();
  const creaseTip = Skia.PathBuilder.Make();
  for (let i = 0; i < fs.length - 1; i++) {
    const a = fs[i];
    const b = fs[i + 1];
    const seam = a.pts.map((p, j) => {
      const q = b.pts[j];
      const w = (p.w + q.w) / 2;
      const ru = (p.u + q.u) / 2 - w * tilt;
      const rn = (p.n + q.n) / 2;
      const rl = Math.hypot(ru, rn) || 1;
      const r = (a.r[j] + b.r[j]) / 2;
      // (on the fingers' surface, out from the pole's line)
      const s = { u: w * tilt + (ru / rl) * (rl + r * 0.6), w, n: (rn / rl) * (rl + r * 0.6) };
      return { s, faces: ((ru / rl) * v3.u + (rn / rl) * v3.n) > 0.12 };
    });
    // the visible run nearest the tips, back toward the knuckles
    let end = -1;
    for (let j = seam.length - 1; j >= 0; j--)
      if (seam[j].faces) {
        end = j;
        break;
      }
    if (end < 1) continue;
    let start = end;
    while (start > 0 && seam[start - 1].faces) start--;
    if (start === end) continue;
    const P = seam.slice(start, end + 1).map((x) => hp.toPage(x.s));
    crease.moveTo(P[P.length - 1].u, P[P.length - 1].v);
    for (let j = P.length - 2; j >= 0; j--) crease.lineTo(P[j].u, P[j].v);
    // (deepest at the tip end: the crease opens there and runs out toward the knuckles)
    const t0 = P[P.length - 1];
    const t1 = P[P.length - 2];
    creaseTip.moveTo(t0.u, t0.v);
    creaseTip.lineTo(t0.u + (t1.u - t0.u) * 0.45, t0.v + (t1.v - t0.v) * 0.45);
  }
  return (
    <Group clip={sil}>
      <Path path={swell.build()} color={MAT.skin.rim} opacity={0.26}>
        <Blur mm={2.4} />
      </Path>
      <Path path={valley.build()} color={MAT.skin.deep} opacity={0}>
        <Blur mm={1.6} />
      </Path>
      <Path path={crease.build()} style="stroke" strokeWidth={1.3} strokeCap="round" strokeJoin="round" color={MAT.skin.deep} opacity={0}>
        <Blur mm={0.6} />
      </Path>
      <Path path={creaseTip.build()} style="stroke" strokeWidth={2.2} strokeCap="round" color={MAT.skin.deep} opacity={0}>
        <Blur mm={0.7} />
      </Path>
    </Group>
  );
}

const torsoOf = (body: SkPath, axis: [Pt, Pt]): Torso => {
  const b = body.getBounds();
  return { axis, box: { x: b.x, y: b.y, width: b.width, height: b.height }, body };
};

/** (2026-11-25, from above) per cast member, the drawing each hand carried on the last moving rig drawn (see topDrawings). */
const lastTopHeld = new Map<string, TopDrawing[]>();
/** The rig's plans for a view (memoised per rig, person and view). */
const cache = new WeakMap<BoomRig, Map<string, { arms: BoomArmPlan[]; torso: Torso; vs: ViewSpec; poleDir: V3; o: OperatorFrame; /** the pole as this view draws it (the rig's, except from the front: frontHandsAside) */ pole: { a: V3; b: V3 } }>>();
export function boomPlans(
  rig: BoomRig,
  who: CastMember,
  view: BoomView,
  /** (dev, the study page's OLD beside NEW) the old hands from the side and from above */ oldSide = false,
  /** (a rig that moves with a drag, B10) the drawing each side hand carried last: kept while it fits (SIDE_HOLD); the
   *  roll each hand carried last (`roll`, true = underhand): kept within UNDERHAND_HOLD of the zone's edge; the drawing
   *  each hand carried from above (`top`; absent on a moving rig: the one it carried on the last such rig drawn) */
  hold?: { side?: readonly SideDrawing[]; roll?: readonly boolean[]; top?: readonly TopDrawing[] },
  /** (dev, the study page) the underhand rule to draw with: OVERHEAD_UNDERHAND unless given ('none': every hand as before) */
  underhand: 'ruledHandOnly' | 'allOverhead' | 'none' = OVERHEAD_UNDERHAND,
) {
  let m = cache.get(rig);
  if (!m) {
    m = new Map();
    cache.set(rig, m);
  }
  // (from above, a moving rig: the drawing each hand carried — given, or remembered from the last such rig drawn)
  const topRemember = view === 'top' && !!hold && !hold.top && !oldSide;
  const topKeep = view === 'top' && hold ? hold.top ?? lastTopHeld.get(who.id) : undefined;
  const key = `${who.id}:${view}${oldSide ? ':old' : ''}${hold?.side ? `:hold=${hold.side.join(',')}` : ''}${hold?.roll ? `:roll=${hold.roll.map(Number).join('')}` : ''}${topKeep ? `:top=${topKeep.join(',')}` : ''}:u=${underhand}`;
  const hit = m.get(key);
  if (hit) {
    if (topRemember) lastTopHeld.set(who.id, topDrawings(hit));
    return hit;
  }
  const turned = rigFrame(rig, who);
  let o = turned.o;
  const shoulders = turned.shoulders;
  let poleDir = unit(sub(rig.pole.a, rig.pole.b)); // (toward the mic's end)
  let pole = rig.pole;
  let arms3 = boomArms(o, shoulders, rig.front, rig.rear, rig.rearArm, rig.elbows);
  let torso: Torso;
  let drawn: (a: BoomArm3) => { s: Pt; far: boolean };
  if (view === 'side') {
    const plan = personPlan(boomSidePose(rig.side), who, {});
    torso = torsoOf(sidePaths(plan).shirt, [plan.hip, plan.neck]);
    // (FrontBoom3, review 2026-11-24: "the near arm rises from the front of the chest"; "the near forearm lies across
    // her hair") the body is drawn in PROFILE, so its arms are solved in the profile's own frame (the pose's facing,
    // never the turn the top view takes) and each from the shoulder AS DRAWN (its page point, its own depth): the
    // upper arm grows out of the drawn shoulder, the elbow out to the arm's own side (toward or away from the viewer),
    // the forearm up to the hand — never swung forward across the face or the hair.
    // (the side pose faces along x: −1 toward −x)
    o = operatorFrame(o.neck, v3(rig.side.facing === 1 ? 1 : -1, 0, 0));
    const k = who.body?.shoulder ?? 1;
    const base = add(o.neck, v3(0, 30, 0));
    const sh0 = { R: add(base, mul(o.R, 168 * (0.6 + 0.4 * k))), L: add(base, mul(o.R, -168 * (0.6 + 0.4 * k))) };
    // (the drawn shoulders are the side plan's: the near one is the arm nearer the viewer)
    const nearSide = dot(sub(sh0.L, sh0.R), { x: 0, y: 0, z: 1 }) > 0 ? 'L' : 'R';
    drawn = (a) => (a.side === nearSide ? { s: plan.arms.near.shoulder, far: false } : { s: plan.arms.far.shoulder, far: true });
    const at = (side: 'L' | 'R'): V3 => {
      const d = side === nearSide ? plan.arms.near.shoulder : plan.arms.far.shoulder;
      return v3(d.u, d.v, sh0[side].z);
    };
    // (a rig may say the FAR arm takes the rear hand from the side: a stance behind the pole's end, where the near
    // arm raised to it would rise across the face)
    // Otherwise (FrontBoom3, review 2026-11-24: "near arm ... over her hair"; "an arm crosses the face") the near arm
    // takes the hand it can reach WITHOUT crossing the face (the head's front half, brow to chin) — the far arm,
    // behind the head, takes the other.
    const hb = plan.head.box;
    const fwd = rig.side.facing === 1 ? 1 : -1;
    const midU = (hb.u0 + hb.u1) / 2;
    // (the face's box reaches down past the chin to the throat: B11, "the near forearm passing just under her chin")
    const face = { u0: Math.min(midU, midU + fwd * (hb.u1 - hb.u0) / 2) - 15, u1: Math.max(midU, midU + fwd * (hb.u1 - hb.u0) / 2), v0: hb.v0 + (hb.v1 - hb.v0) * 0.08, v1: hb.v1 + 45 };
    const crosses = (h: V3) => {
      const s = plan.arms.near.shoulder;
      // (the arm's line from the shoulder to the hand, its elbow sagging a little below it)
      for (let i = 1; i < 24; i++) {
        const t = i / 24;
        const u = s.u + (h.x - s.u) * t;
        const v = s.v + (h.y - s.v) * t + 60 * Math.sin(Math.PI * t);
        if (u > face.u0 && u < face.u1 && v > face.v0 && v < face.v1) return true;
      }
      return false;
    };
    const farSide: 'L' | 'R' = nearSide === 'L' ? 'R' : 'L';
    const cRear = crosses(rig.rear);
    const cFront = crosses(rig.front);
    const force: 'L' | 'R' | undefined = rig.sideRearFar ? farSide : cRear && !cFront ? farSide : cFront && !cRear ? nearSide : undefined;
    arms3 = boomArms(o, { L: at('L'), R: at('R') }, rig.front, rig.rear, rig.rearArm, rig.elbows, force);
  } else if (view === 'top') {
    const plan = personTopPlan(rigTop(rig), who, {});
    torso = torsoOf(topPaths(plan).torso, plan.torsoAxis);
    drawn = (a) => ({ s: vs.proj(a.shoulder), far: false });
  } else {
    const F = personFrontPlan(FRONT_STANDING, who, FRONT_OPTS);
    torso = torsoOf(frontPaths(F).shirt, F.axis);
    // (front view only: an overhead hold seen from the front puts the hands either side of the head)
    const aside = frontHandsAside(rig, o, poleDir);
    if (aside) {
      poleDir = aside.poleDir;
      pole = aside.pole;
      arms3 = boomArms(o, shoulders, aside.front, aside.rear, rig.rearArm, rig.elbows);
    }
    drawn = (a) => {
      const s = F.arms[a.side === 'R' ? 0 : 1].shoulder;
      // (the operator's right on the viewer's left)
      const out = a.side === 'R' ? -1 : 1;
      return a.fist.y < a.shoulder.y ? { s: { u: s.u + out * FRONT_ROOT_SHIFT.out, v: s.v + FRONT_ROOT_SHIFT.down }, far: false } : { s, far: false };
    };
  }
  // (2026-11-25) the hand's roll about the pole: underhand where the rule and the overhead zone say so (the hold kept
  // through a drag) — every joint and point as it was
  const under = underhandOf(rig, arms3, underhand, hold?.roll);
  arms3 = arms3.map((a, i) => (under[i] ? { ...a, under: true } : a));
  const vs = viewOf(view, o);
  const at = arms3.map((a) => {
    const d = drawn(a);
    // (a shoulder that rose toward a reach carries the sleeve's root with it)
    const l = a.lift ? vs.proj(add(a.shoulder, mul(a.lift, -1))) : null;
    const lifted = l ? { u: d.s.u + (vs.proj(a.shoulder).u - l.u), v: d.s.v + (vs.proj(a.shoulder).v - l.v) } : d.s;
    return { a, d, lifted };
  });
  let arms = at.map(({ a, d, lifted }) => boomArmPlan(o, a, poleDir, vs, lifted, d.far, view === 'front'));
  if (view === 'side' && POLE_SIDE_HANDS && !oldSide) {
    // (2026-11-24: ONE LOOK PER HAND) each hand the approved drawing the camera really sees — end-on from the thumb end,
    // else the flat drawing — or, where none can be placed, its old hand, saying why (sideFace)
    // (kept by arm: the hold names each arm's drawing in the plan's own order, L then R)
    const keep = hold?.side;
    arms = at.map(({ a, d, lifted }, i) => poleSideArm(o, a, poleDir, vs, lifted, d.far, keep?.[i], pole).plan);
  }
  if (view === 'top' && POLE_TOP_HANDS && !oldSide) {
    // (each hand the approved hand from above where the camera sees that view; else its old hand, saying why)
    // (2026-11-25: an underhand hand the approved underhand drawing where it fits, kept through a drag: topKeep)
    arms = at.map(({ a, d, lifted }, i) => poleTopArm(o, a, poleDir, vs, lifted, d.far, topKeep?.[i]).plan);
  }
  const out = { arms, torso, vs, poleDir, o, pole };
  m.set(key, out);
  if (topRemember) lastTopHeld.set(who.id, topDrawings(out));
  return out;
}

/**
 * (2026-11-25) THE TOP HANDS' DRAWINGS HELD THROUGH A DRAG. A moving rig (one drawn with a `hold`: B10's dragged boom)
 * whose caller names no `hold.top` keeps, per cast member, the drawing each hand carried from above on the last such rig
 * drawn — the same "decided with what it carried last" as the side view's hold (b10Sideline/scene holdFor), kept here
 * because that caller builds its hold from the side view only. Every layer that draws the same rig gets the same
 * hands (a drawing chosen with its own hold keeps itself). Static rigs (no `hold`) never read it. (The map: lastTopHeld,
 * above boomPlans.)
 */
/** The drawing each hand carries from above (the plan's arm order): what a moving rig may pass back as `hold.top`. */
export const topDrawings = (B: { arms: readonly BoomArmPlan[] }): TopDrawing[] => B.arms.map((a) => a.hand.topFace?.drawing ?? 'old');

/** (LessonArt.poleHandsOver, 2026-11-24) a disk round one fist on the page (side: x, y; from above: x, z): a lesson
 *  re-paints only its FRONT fist — the one the engine's pole runs into — over that pole. */
export function fistDisk(view: string, p: V3, r = 130): SkPath {
  const q = Skia.PathBuilder.Make();
  q.addCircle(p.x, view === 'side' ? p.y : p.z, r);
  return q.build();
}

/** The drawing each side hand carries (in the plan's arm order): what a moving rig passes back as its `hold`. */
export const sideDrawings = (B: ReturnType<typeof boomPlans>): SideDrawing[] => B.arms.map((a) => a.hand.sideFace?.drawing ?? 'old');
/** The roll each hand carries (true = underhand; the plan's arm order): what a moving rig passes back as `hold.roll`. */
export const sideRolls = (B: ReturnType<typeof boomPlans>): boolean[] => B.arms.map((a) => !!a.hand.arm.under);

/**
 * THE OVERHEAD HOLD FROM THE FRONT, HANDS EITHER SIDE OF THE HEAD (coordinator 2026-11-24, on the front view: "her
 * left arm rises straight up in front of her face"). In a real overhead hold the arms go up either side of the head.
 * The front view (drawn by no lesson) therefore places the two hands its own way — the rig's lesson points are
 * untouched and the side and top views still use them: centred over the operator (on her neck's line, at the rig's
 * hands' mean height and mean distance in front of her), FRONT_HAND_GAP apart across her, the pole through both,
 * gently sloped as the rig's pole (a quarter of its rise, at most FRONT_MAX_RISE), the mic's end on the same side,
 * the pole's ends as far beyond each hand as the rig's. Held low (the hands not above the neck): unchanged.
 */
export const FRONT_HAND_GAP = 500;
const FRONT_MAX_RISE = 60;
function frontHandsAside(rig: BoomRig, o: OperatorFrame, poleDir0: V3): { front: V3; rear: V3; pole: { a: V3; b: V3 }; poleDir: V3 } | null {
  if (!(rig.front.y < o.neck.y - 80 && rig.rear.y < o.neck.y - 80)) return null;
  const mid = mul(add(rig.front, rig.rear), 0.5);
  const fwd = dot(sub(mid, o.neck), o.F);
  const side = dot(sub(rig.front, rig.rear), o.R) >= 0 ? 1 : -1;
  const across = v3(o.R.x * side, 0, o.R.z * side);
  const C = add(v3(o.neck.x, mid.y, o.neck.z), mul(v3(o.F.x, 0, o.F.z), fwd));
  const rise = Math.max(-FRONT_MAX_RISE, Math.min(FRONT_MAX_RISE, (rig.front.y - rig.rear.y) * 0.25));
  const front = add(C, add(mul(across, FRONT_HAND_GAP / 2), v3(0, rise / 2, 0)));
  const rear = add(C, add(mul(across, -FRONT_HAND_GAP / 2), v3(0, -rise / 2, 0)));
  const dir = unit(sub(front, rear));
  const la = Math.max(0, dot(sub(rig.pole.a, rig.front), poleDir0));
  const lb = Math.max(0, dot(sub(rig.rear, rig.pole.b), poleDir0));
  return { front, rear, poleDir: dir, pole: { a: add(front, mul(dir, la)), b: sub(rear, mul(dir, lb)) } };
}

/**
 * FROM THE FRONT, ARMS RAISED (FrontBoom3, review 2026-11-24: "each upper arm ends in a square corner beside the
 * torso"): the front shirt is cut for hanging arms — its outline runs from the trapezius out over the shoulder cap
 * and back in to the armpit. With the arms up the cap goes up with the sleeve: the region outside the line from the
 * trapezius's end to the armpit (each side) is taken off the shirt, so the torso's side runs straight up into the
 * raised sleeve.
 */
const capsCache = new Map<string, SkPath>();
function frontCapsOff(who: CastMember): SkPath {
  const hit = capsCache.get(who.id);
  if (hit) return hit;
  const F = personFrontPlan(FRONT_STANDING, who, FRONT_OPTS);
  const pts = F.shirt;
  const cx = F.axis[1].u;
  const top = F.axis[1].v;
  const outB = Skia.PathBuilder.Make();
  for (const s of [-1, 1]) {
    const side = pts.filter((q) => (q.u - cx) * s > 0);
    // (the shoulder's corner: the widest point near the top; the trapezius's end a little above and in; the armpit
    // the side's first point well below the corner)
    const near = side.filter((q) => q.v < top + 260);
    if (!near.length) continue;
    const corner = near.reduce((a, q) => (Math.abs(q.u - cx) > Math.abs(a.u - cx) ? q : a));
    const trap = { u: corner.u - s * 30, v: corner.v - 22 };
    // (down the side: everything outside the shirt's own side points to the chest's lower part — whatever the hanging
    // arm's cut put outside it: the cap, the sleeve's root)
    const down = side.filter((q) => q.v > corner.v + 55 && q.v < corner.v + 320).sort((a, b) => a.v - b.v);
    if (!down.length) continue;
    outB.moveTo(trap.u, trap.v);
    for (const q of down) outB.lineTo(q.u - s * 1, q.v);
    const last = down[down.length - 1];
    outB.lineTo(last.u + s * 400, last.v);
    outB.lineTo(trap.u + s * 400, trap.v - 300);
    outB.close();
  }
  const out = outB.build();
  capsCache.set(who.id, out);
  return out;
}

/**
 * THE ARMPIT AND THE TOP OF THE SHOULDER, ARMS RAISED, FROM THE FRONT (FrontBoom4, owner 2026-11-24: "Both new
 * armpits need better transition"). Where a raised arm leaves the torso the sleeve and the shirt are one cloth: a
 * raised arm pulls the shirt's side seam up into a smooth concave curve under the arm, so from the side of the chest
 * the outline curves up into the underside of the sleeve in ONE soft line; on top the trapezius runs on into the
 * deltoid the same way. Each junction (the torso's side with the sleeve's underside; the trapezius with the sleeve's
 * upper edge) is filled with a fillet: the two outlines' lines meet at a corner, the curve leaves each line tangent to
 * it and bows in toward the corner, and the cloth between the curve and the corner — and over the sleeve's cut root
 * and the shirt's edge there — is the shirt's own cloth in the torso's own light, its inner edges soft. Drawing only.
 */
export type FrontPit = { /** which of the plan's arms */ arm: number; /** the cloth (inner edges soft) */ fill: SkPath; /** the side of the curve the cloth is on */ keep: SkPath; /** the curve (open) */ edge: SkPath; /** (the armpit) the sleeve's corner outside the curve, taken off the arm */ erase: SkPath | null };
const P2 = (u: number, v: number): Pt => ({ u, v });
const add2 = (a: Pt, b: Pt): Pt => P2(a.u + b.u, a.v + b.v);
const sub2 = (a: Pt, b: Pt): Pt => P2(a.u - b.u, a.v - b.v);
const mul2 = (a: Pt, k: number): Pt => P2(a.u * k, a.v * k);
const dot2 = (a: Pt, b: Pt) => a.u * b.u + a.v * b.v;
const cross2 = (a: Pt, b: Pt) => a.u * b.v - a.v * b.u;
const unit2 = (a: Pt): Pt => mul2(a, 1 / (Math.hypot(a.u, a.v) || 1));
/** Where the lines p + t·d and q + s·e meet (null: about parallel). */
function meet(p: Pt, d: Pt, q: Pt, e: Pt): Pt | null {
  const c = cross2(d, e);
  if (Math.abs(c) < 0.12) return null;
  return add2(p, mul2(d, cross2(sub2(q, p), e) / c));
}
/** The farthest (or, `near`, the nearest) point of a closed outline from `c` along the ray `n` (null: it misses). */
function rayHit(poly: readonly Pt[], c: Pt, n: Pt, near = false): Pt | null {
  if (near) {
    let bestN = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const e = sub2(poly[(i + 1) % poly.length], a);
      const den = cross2(n, e);
      if (Math.abs(den) < 1e-9) continue;
      const w = sub2(a, c);
      const x = cross2(w, e) / den;
      const y = cross2(w, n) / den;
      if (y >= 0 && y <= 1 && x > 0 && x < bestN) bestN = x;
    }
    return bestN < Infinity ? add2(c, mul2(n, bestN)) : null;
  }
  let best = -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const e = sub2(b, a);
    const den = cross2(n, e);
    if (Math.abs(den) < 1e-9) continue;
    const w = sub2(a, c);
    const x = cross2(w, e) / den;
    const y = cross2(w, n) / den;
    if (y >= 0 && y <= 1 && x > best) best = x;
  }
  return best > 0 ? add2(c, mul2(n, best)) : null;
}
const polyPath = (pts: Pt[]) => {
  const p = Skia.PathBuilder.Make();
  p.moveTo(pts[0].u, pts[0].v);
  for (const q of pts.slice(1)) p.lineTo(q.u, q.v);
  p.close();
  return p.build();
};
/**
 * One junction's curve: from A1 (on the first outline, leaving it along `ta`) to B1 (joining the second outline along
 * `tb`), a cubic tangent to each; `inA`, `inB` the material's side of each outline (unit). `erase`: the corner of the
 * drawn sleeve that lies OUTSIDE the curve (the armpit), to be taken off the arm.
 */
function junction(arm: number, A1: Pt, ta: Pt, B1: Pt, tb: Pt, inA: Pt, inB: Pt, k: number, erase: boolean, /** how far the first outline is taken as a straight line past A1 (0: the trapezius, which curves) */ extA = 70): FrontPit {
  const c1 = add2(A1, mul2(ta, k));
  const c2 = sub2(B1, mul2(tb, k));
  const at = (t: number): Pt => {
    const s = 1 - t;
    return P2(s * s * s * A1.u + 3 * s * s * t * c1.u + 3 * s * t * t * c2.u + t * t * t * B1.u, s * s * s * A1.v + 3 * s * s * t * c1.v + 3 * s * t * t * c2.v + t * t * t * B1.v);
  };
  const curve = (p: ReturnType<typeof Skia.Path.Make>) => p.cubicTo(c1.u, c1.v, c2.u, c2.v, B1.u, B1.v);
  const edgeB = Skia.PathBuilder.Make();
  edgeB.moveTo(A1.u, A1.v);
  const edge = edgeB.build();
  curve(edge);
  const M = at(0.5);
  const inM = unit2(add2(inA, inB));
  // (the material's side of the curve, near it: along each outline out past the curve's end, then into the body)
  const keep = Skia.Path.Make();
  const kA = sub2(A1, mul2(ta, extA));
  const kB = add2(B1, mul2(tb, 70));
  keep.moveTo(kA.u, kA.v);
  if (extA > 0) keep.lineTo(A1.u, A1.v);
  curve(keep);
  for (const q of [kB, add2(kB, mul2(inB, 150)), add2(M, mul2(inM, 150)), add2(kA, mul2(inA, 150))]) keep.lineTo(q.u, q.v);
  keep.close();
  // (the cloth: from a little outside the curve — clipped to it — over both outlines' ends and some way in, deep
  // enough that the sleeve's root over the chest dissolves into the shirt)
  const eA = sub2(A1, mul2(ta, Math.min(28, extA)));
  const eB = add2(B1, mul2(tb, 24));
  const fill = polyPath([sub2(eA, mul2(inA, 30)), sub2(M, mul2(inM, 30)), sub2(eB, mul2(inB, 30)), add2(eB, mul2(inB, 55)), add2(M, mul2(inM, 80)), add2(eA, mul2(inA, 70))]);
  let cut: SkPath | null = null;
  if (erase) {
    // (between the curve, the sleeve's underside running on down from B1, and the torso's side running on down from A1)
    const down = mul2(ta, -1);
    const X = meet(B1, tb, A1, down);
    const ok = X && dot2(sub2(X, A1), down) > 0 && dot2(sub2(X, B1), tb) < 0 && Math.hypot(X.u - A1.u, X.v - A1.v) < 400;
    const p = Skia.Path.Make();
    p.moveTo(B1.u, B1.v);
    if (ok && X) p.lineTo(X.u, X.v);
    else {
      const q1 = sub2(B1, mul2(tb, 300));
      const q2 = add2(A1, mul2(down, 300));
      p.lineTo(q1.u, q1.v);
      p.lineTo(q2.u, q2.v);
    }
    p.lineTo(A1.u, A1.v);
    curve(p);
    p.close();
    cut = p;
  }
  return { arm, fill, keep, edge, erase: cut };
}

const pitCache = new WeakMap<object, FrontPit[]>();
/** (dev) the junctions' construction drawn over the figure (the cloth hidden). */
const PIT_DEBUG = false;
const PIT_LINES = true;
/** The junctions' sizes (mm): where on the sleeve's underside the armpit's curve joins it (from the sleeve's root),
 *  how far below the torso's first side point it leaves the side, its tangents' share of the chord; on top, how far
 *  along the trapezius and up the sleeve's edge the curve runs from their corner. */
const PIT = { underAt: 100, pitDown: 0, pitK: 0.42, topA: 30, topB: 40 };
/** Each raised arm's two fillets from the front (none for an arm held low). */
export function frontPits(B: ReturnType<typeof boomPlans>, who: CastMember): FrontPit[] {
  const hit = pitCache.get(B);
  if (hit) return hit;
  const F = personFrontPlan(FRONT_STANDING, who, FRONT_OPTS);
  const cx = F.axis[1].u;
  const top = F.axis[1].v;
  const out: FrontPit[] = [];
  B.arms.forEach((ap, armI) => {
    const a = ap.arm;
    if (!(a.elbow.v < a.shoulder.v)) return;
    const s = a.shoulder;
    const side = s.u < cx ? -1 : 1;
    const du = unit2(sub2(a.elbow, s));
    // (the sleeve's underside: square to the upper arm, toward the arm's own side)
    let nL = P2(-du.v, du.u);
    if (nL.u * side < 0) nL = mul2(nL, -1);
    const nM = mul2(nL, -1);
    const at = (t: number, n: Pt) => rayHit(a.upper, add2(s, mul2(du, t)), n);
    const L0 = at(PIT.underAt, nL);
    const L1 = at(PIT.underAt + 70, nL);
    const M0 = at(110, nM);
    const M1 = at(200, nM);
    // the torso's side below the armpit and the trapezius (the shirt's own points, as frontCapsOff reads them)
    const pts = F.shirt.filter((q) => (q.u - cx) * side > 0);
    const near = pts.filter((q) => q.v < top + 260);
    if (!near.length) return;
    const corner = near.reduce((p, q) => (Math.abs(q.u - cx) > Math.abs(p.u - cx) ? q : p));
    const down = pts.filter((q) => q.v > corner.v + 55 && q.v < corner.v + 320).sort((p, q) => p.v - q.v);
    const trapz = pts.filter((q) => q.v < corner.v - 30 && Math.abs(q.u - cx) > Math.abs(corner.u - cx) * 0.55).sort((p, q) => Math.abs(p.u - cx) - Math.abs(q.u - cx));
    if (L0 && L1 && down.length >= 2) {
      // THE ARMPIT: from the torso's side at the armpit, up and round into the sleeve's underside
      const Ld = unit2(sub2(L1, L0)); // (up the sleeve's underside)
      const Td = unit2(sub2(down[1], down[0])); // (down the torso's side)
      const A1 = add2(down[0], mul2(Td, PIT.pitDown));
      const k = Math.hypot(L0.u - A1.u, L0.v - A1.v) * PIT.pitK;
      out.push(junction(armI, A1, mul2(Td, -1), L0, Ld, P2(-side, 0), nM, k, true));
    }
    if (M0 && M1 && trapz.length >= 2) {
      // THE TOP OF THE SHOULDER (FrontBoom5: read from the drawn outlines themselves, never from straight lines they do
      // not follow): down the sleeve's upper edge to where it meets the shirt's top (J); the curve leaves the shirt's
      // top a little toward the neck from J and runs up into the sleeve's upper edge a little above J
      const Md = unit2(sub2(M1, M0)); // (up the sleeve's upper edge)
      let J: Pt | null = null;
      for (let t = 0; t < 500; t += 2) {
        const q = sub2(M1, mul2(Md, t));
        if (inPoly(q, F.shirt)) {
          J = q;
          break;
        }
      }
      const A1 = J ? rayHit(F.shirt, P2(J.u - side * PIT.topA, J.v - 300), P2(0, 1), true) : null;
      if (J && A1) {
        const B1 = add2(J, mul2(Md, PIT.topB));
        out.push(junction(armI, A1, unit2(sub2(J, A1)), B1, Md, P2(0, 1), nL, Math.hypot(B1.u - A1.u, B1.v - A1.v) * 0.42, false, 0));
      }
    }
  });
  pitCache.set(B, out);
  return out;
}

/** The fillets painted: the shirt's cloth in the torso's own light (frontPlan's TorsoLight: across the torso's axis,
 *  darkening down it), the inner edges soft, the curve the figure's outline. */
function FrontPits({ pits, who }: { pits: FrontPit[]; who: CastMember }) {
  const { MAT } = useLook();
  const lite = useFigureScale().level === 'lite';
  if (!pits.length) return null;
  const F = personFrontPlan(FRONT_STANDING, who, FRONT_OPTS);
  const [s0, e0] = across(F.axis[0], F.axis[1], 190);
  const b = frontPaths(F).shirt.getBounds();
  return (
    <Group>
      {pits.map((p, i) => (
        <Group key={i}>
          <Group clip={p.keep} opacity={PIT_DEBUG ? 0 : 1}>
            <Path path={p.fill}>
              <LinearGradient start={vec(s0.u, s0.v)} end={vec(e0.u, e0.v)} colors={MAT.shirt.form} positions={MAT.shirt.pos} />
              <Blur mm={lite ? 4 : 5} />
            </Path>
            <Path path={p.fill}>
              <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.height)} colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)']} />
              <Blur mm={lite ? 4 : 5} />
            </Path>
          </Group>
          <Path path={p.edge} style="stroke" strokeWidth={1} color={MAT.shirt.edge} opacity={0.5} />
          {PIT_DEBUG && PIT_LINES ? (
            <Group>
              <Path path={p.fill} style="stroke" strokeWidth={2} color="red" />
              <Path path={p.keep} style="stroke" strokeWidth={2} color="cyan" />
              <Path path={p.edge} style="stroke" strokeWidth={3} color="yellow" />
              {p.erase ? <Path path={p.erase} style="stroke" strokeWidth={2} color="magenta" /> : null}
            </Group>
          ) : null}
        </Group>
      ))}
    </Group>
  );
}

/**
 * THE OPERATOR'S STANCE FROM THE SIDE (FrontBoom3, review 2026-11-24: "only one leg visible"; "legs read as one
 * column"): a boom operator stands braced, one foot a little ahead of the other — so from the side both legs show,
 * the front leg toward the way they face. Drawing only: the hips, the body and every lesson point stay.
 */
const stanceCache = new WeakMap<PlayerPose, PlayerPose>();
export function boomSidePose(p: PlayerPose): PlayerPose {
  const hit = stanceCache.get(p);
  if (hit) return hit;
  const fwd = p.facing === 1 ? 1 : -1;
  const out: PlayerPose = {
    ...p,
    kneeR: { u: p.kneeR.u + fwd * 70, v: p.kneeR.v - 6 },
    footR: { u: p.footR.u + fwd * 150, v: p.footR.v },
    kneeL: { u: p.kneeL.u - fwd * 40, v: p.kneeL.v },
    footL: { u: p.footL.u - fwd * 110, v: p.footL.v },
  };
  stanceCache.set(p, out);
  return out;
}

/** The pole runs past the operator's far side (from the side view: behind the body at the body's own x). */
export function poleFarSide(rig: BoomRig): boolean {
  const { a, b } = rig.pole;
  const nx = rig.side.neck.u;
  if (Math.abs(b.x - a.x) < 1) return false;
  const t = (nx - a.x) / (b.x - a.x);
  const z = a.z + (b.z - a.z) * Math.max(-0.5, Math.min(1.5, t));
  const y = a.y + (b.y - a.y) * Math.max(-0.5, Math.min(1.5, t));
  // (only where it passes the body: below the top of the head)
  return y > rig.side.neck.v - 290 && z < rig.top.neck.v - 60;
}

/** The boom operator in the new look. `pole` false: the pole is the scene's own (only the pieces through the
 *  fists are drawn here); `dim` fades the whole operator as one layer. */
export function BoomOperatorV2({ view, rig, who, dim = 0.82, pole = true, assumePtPerMm, part = 'all', debug = false, oldSide = false, hold, underhand = OVERHEAD_UNDERHAND }: { view: BoomView; rig: BoomRig; who: CastMember; dim?: number; pole?: boolean; assumePtPerMm?: number; /** 'hands': the two fists alone (with the pole's piece inside each), painted again over a pole the engine draws */ part?: 'all' | 'hands'; /** (dev) the rig's points and the solved joints as dots */ debug?: boolean; /** (dev, the study page) the side view's old hands beside the new */ oldSide?: boolean; /** (a rig that moves with a drag) the drawing and the roll each side hand carried last (boomPlans) */ hold?: { side?: readonly SideDrawing[]; roll?: readonly boolean[]; top?: readonly TopDrawing[] }; /** (dev, the study page) the underhand rule to draw with */ underhand?: 'ruledHandOnly' | 'allOverhead' | 'none' }) {
  const v = useFigureScale();
  const ptPerMm = v.ptPerMm ?? assumePtPerMm ?? null;
  const level = levelOf({ ptPerMm, level: v.level });
  const B = boomPlans(rig, who, view, oldSide, hold, underhand);
  const proj = B.vs.proj;
  const hands = B.arms.map((a) => handSil(a.hand));
  // (2026-11-24) joined as a true union, so a hand's own HOLE (an end-on fist's ring of skin round the pole's section)
  // stays a hole: the scene's pole shows through it — joined contour by contour, the hole was filled and left empty
  // (a black gap where the pole should be)
  const handsAll = hands.reduce((acc, p) => Skia.Path.MakeFromOp(acc, p, PathOp.Union) ?? acc, Skia.Path.Make());
  // (2026-11-25, the low underhand hand from above: the hand's outline crosses the pole lengthwise over the wrist, and the
  // pole's dark rim — drawn under its tube — showed as a hairline along that edge through the clip's soft edge. With that
  // hand the pole is drawn whole in its own layer and the hands' outlines taken out of it once, so the edge is one soft
  // edge with no rim in it. Only with that hand, so no other picture changes.)
  const poleOneEdge = B.arms.some((a) => a.hand.painter === 'poleTopUnderLow');
  const poleArt = !pole ? null : poleOneEdge ? (
    <Group layer={<Paint />}>
      <PoleSeg a={B.pole.a} b={B.pole.b} proj={proj} />
      <Path path={handsAll} color="black" blendMode="dstOut" />
    </Group>
  ) : (
    <Group clip={handsAll} invertClip>
      <PoleSeg a={B.pole.a} b={B.pole.b} proj={proj} />
    </Group>
  );
  const frontBody = view === 'front' ? Skia.Path.MakeFromOp(B.torso.body, frontCapsOff(who), PathOp.Difference) ?? undefined : undefined;
  const pits = view === 'front' ? frontPits(B, who) : [];
  const eraseOf = (i: number) => pits.filter((p) => p.arm === i && p.erase).reduce<SkPath | null>((acc, p) => (acc ? Skia.Path.MakeFromOp(acc, p.erase!, PathOp.Union) ?? acc : p.erase), null);
  // (FrontBoom5, front) each raised sleeve reads the shirt as reaching into its junctions' curves: no sleeve outline is
  // drawn over the shirt's cloth there
  const torsoFor = (i: number): Torso => {
    const add = pits.filter((p) => p.arm === i).map((p) => Skia.Path.MakeFromOp(p.fill, p.keep, PathOp.Intersect)).filter((p): p is SkPath => !!p);
    if (!add.length) return B.torso;
    const body = add.reduce((acc, p) => Skia.Path.MakeFromOp(acc, p, PathOp.Union) ?? acc, B.torso.body);
    return { ...B.torso, body };
  };
  const arm = (a: BoomArmPlan, i: number) => <BoomArmArt key={i} ap={a} torso={torsoFor(i)} poleDir={B.poleDir} proj={proj} toward={B.vs.toward} front={view === 'front'} frontBody={frontBody} erase={eraseOf(i)} />;
  let body: ReactNode;
  if (part === 'hands') {
    // (a far hand from the side: never over the body or the head that hide it)
    let hide: SkPath | null = null;
    if (view === 'side') {
      const sp = sidePaths(personPlan(boomSidePose(rig.side), who, {}));
      hide = [sp.skull, sp.hair, sp.neck].reduce((acc, p) => {
        const q = acc.copy();
        q.addPath(p);
        return q;
      }, B.torso.body.copy());
    }
    body = (
      <Group>
        {B.arms.map((a, i) => {
          // (only the hand itself, round its fist: nothing else the hand's painter carries)
          const c = proj(a.hand.arm.fist);
          const near = Skia.PathBuilder.Make();
          near.addCircle(c.u, c.v, 120);
          // (2026-11-24, B10: "the fists painted again do not land on her hands") never a Group given `invertClip` with
          // no clip (the near hand's wrapper had its clip undefined and invertClip set false): on this Skia build such a Group
          // left the canvas's save and restore unbalanced, so everything drawn after the first fist lost the scene's own
          // placement and was drawn off her hands. The far hand's clip is given only where it has one.
          const art = <BoomHandArt ap={a} poleDir={B.poleDir} proj={proj} toward={B.vs.toward} />;
          const shown = a.far ? <Group layer={dimLayer(FAR_SKIN_DIM)}>{hide ? <Group clip={hide} invertClip>{art}</Group> : art}</Group> : art;
          return (
            <Group key={i} clip={near.build()}>
              {shown}
            </Group>
          );
        })}
      </Group>
    );
  } else if (view === 'side') {
    // (FrontBoom2: a pole held low passes the operator's FAR side — behind the body from this side, never through it)
    const poleBehind = poleFarSide(rig);
    const far = B.arms.filter((a) => a.far);
    const near = B.arms.filter((a) => !a.far);
    body = (
      <Group>
        {far.map(arm)}
        {poleBehind ? poleArt : null}
        <PersonSideV2 pose={boomSidePose(rig.side)} who={who} opts={{ noArm: 'both' }} />
        {poleBehind ? null : poleArt}
        {near.map(arm)}
      </Group>
    );
  } else if (view === 'top') {
    // (the lower hand first)
    const order = [...B.arms].sort((p, q) => q.hand.arm.fist.y - p.hand.arm.fist.y);
    body = (
      <Group>
        <PersonTopV2 pose={rigTop(rig)} who={who} />
        {order.map(arm)}
        {poleArt}
      </Group>
    );
  } else {
    body = (
      <Group>
        <Group layer={<Paint />}>
          <PersonFrontV2 pose={FRONT_STANDING} who={who} opts={FRONT_OPTS} arms={false} />
          {/* (FrontBoom3) arms raised: the shirt's shoulder caps of a hanging arm off (the raised sleeve takes them) */}
          {B.arms.some((a) => a.hand.arm.fist.y < a.hand.arm.shoulder.y) ? <Path path={frontCapsOff(who)} color="black" blendMode="dstOut" /> : null}
        </Group>
        {/* (FrontBoom4) the armpits and the shoulders' tops: one soft line from the shirt into each raised sleeve —
            the shirt's cloth under the sleeves, showing only where neither covers the junction (FrontBoom5: painted
            over the sleeve it showed as a patch of another tone) */}
        <FrontPits pits={pits} who={who} />
        {B.arms.map(arm)}
        {poleArt}
      </Group>
    );
  }
  const dbg = debug
    ? (() => {
        const dot = (p: V3, r: number) => {
          const q = Skia.PathBuilder.Make();
          const c = proj(p);
          q.addCircle(c.u, c.v, r);
          return q.build();
        };
        return (
          <Group>
            <Path path={dot(rig.front, 30)} color="yellow" />
            <Path path={dot(rig.rear, 30)} color="orange" />
            {B.arms.map((a, i) => (
              <Group key={i}>
                <Path path={dot(a.hand.arm.fist, 16)} color={i ? 'blue' : 'red'} />
                <Path path={dot(a.hand.arm.shoulder, 16)} color={i ? 'cyan' : 'magenta'} />
                <Path path={dot(a.hand.arm.elbow, 12)} color="lime" />
              </Group>
            ))}
          </Group>
        );
      })()
    : null;
  return (
    <FigureScale ptPerMm={ptPerMm} level={level}>
      <FigureLook look={who.look}>
        <Group layer={dim < 1 ? <Paint opacity={dim} /> : undefined}>
          <Fragment>{body}</Fragment>
        </Group>
        {dbg}
      </FigureLook>
    </FigureScale>
  );
}
