/**
 * THE BODY-WORN FAMILY — the look (charter §2 layer 3). Lab 7 group 2 (B05,
 * B02); shared with the later body-worn lessons. Real objects, lit from the
 * upper left, in the engine's two views (side: u = x, v = y; top: u = x,
 * v = z — frame V of the wearer, mm). Static: nothing moves by itself (D8).
 * The model is bodyWorn.ts.
 *
 *   Jacket       a jacket over the shared figure's shirt: its front edge and
 *                the lapel's roll from the side, the lapels from above, a tie
 *                (optional) — where a lav clips.
 *   LavClip      a lavalier's spring clip on a garment edge.
 *   LavCable     the lav's cable: the broadcast loop at the clip, down inside
 *                the shirt (dashed), the secondary loop and its tape, round
 *                to the pack at the back of the belt — drawn TAUT (no loops)
 *                when a move pulls on it, with a tug mark at the capsule. The
 *                tape stays drawn once a move has used the secondary loop's
 *                spare cable: the loop runs straight, a tug mark at the tape.
 *   BeltPack     a bodypack transmitter on the belt with its antenna.
 *   FabricOver   one layer of shirt drawn over a concealed capsule.
 *   HeadsetFrame a headset's ear hook and its thin boom along the cheek to
 *                the capsule (the capsule itself is the mic art).
 *   BreathJet    the plosive air jet out of the lips (a simplified cone).
 *   StandingPresenter  the voice family's standing figure in a jacket, the
 *                bodypack on the belt (`headless` for a step that draws the
 *                head turned).
 *   MovePresenter the same wearer in each move of THE LOOPS: standing, seated
 *                on a chair, turning (an arrow at the waist), arms out.
 */
import { useMemo } from 'react';
import { BlurMask, DashPathEffect, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import type { ViewId, Vec3 } from '../../../engine/model/types.ts';
import { EAR as EAR0, EAR_HALF as EAR_HALF0, HEAD_C } from '../voice/voiceSpec.ts';
import { VoiceFigure } from '../voice/VoiceArt';
import { PlayerBehind, PlayerInFront } from '../players/PlayerFigure';
import { SINGER_SIDE, SINGER_TOP } from '../voice/voicePose.ts';
import { StudioChair } from './BroadcastArt';
import { HOST, SEAT_Y } from './talkerPose.ts';
import { castFor, type CastMember, type RoleKey } from '../figureV2/cast';
import { PersonSideV2, PersonTopV2 } from '../figureV2/personV2';
import { personTopPlan, type PersonTopOpts } from '../figureV2/topPerson.ts';
import { topPaths } from '../figureV2/FigureV2Top';
import type { PlayerPose } from '../players/playerPose.ts';
import { BREATH_JET, BODY_DIMS, CHEST_X, MOVE_POSES, NECK_Y, packAt, type MoveId } from './bodyWorn.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = () => Skia.Path.Make();
const DEG = Math.PI / 180;
const AMBER = '#ffc64d';
const RED = '#ff6b5e';
/** The lav cable where it shows and its loops: light, so it reads on the dark stage. */
const CABLE_INK = '#d5d9e2';
const JACKET = ['#4f535c', '#363940', '#24262b', '#141518'];
const vOf = (view: ViewId, p: Vec3) => (view === 'side' ? p.y : p.z);

/* ── the jacket and the tie ── */

function jacketPaths(view: ViewId, standing: boolean, tie: boolean) {
  const body = Skia.PathBuilder.Make();
  const roll = Skia.PathBuilder.Make();
  const tieP = Skia.PathBuilder.Make();
  const collar = Skia.PathBuilder.Make();
  const notch = Skia.PathBuilder.Make();
  const button = Skia.PathBuilder.Make();
  const welt = Skia.PathBuilder.Make();
  const X = CHEST_X;
  const hem = NECK_Y + (standing ? 600 : 470);
  if (view === 'side') {
    // The jacket's front panel seen edge-on over the shirt: a thin layer from
    // the shoulder down the chest to the hem, its lapel rolling open at the top.
    body.moveTo(X - 30, NECK_Y + 6);
    body.cubicTo(X - 6, NECK_Y + 40, X + 4, NECK_Y + 120, X + 5, NECK_Y + 230);
    body.lineTo(X + 7, hem - 30);
    body.cubicTo(X + 6, hem, X - 4, hem + 6, X - 18, hem);
    body.lineTo(X - 14, NECK_Y + 230);
    body.cubicTo(X - 16, NECK_Y + 120, X - 26, NECK_Y + 50, X - 44, NECK_Y + 14);
    body.close();
    // The lapel's roll line: from the collar out and down to the top button,
    // its notch standing a little off the chest near the collar.
    roll.moveTo(X - 26, NECK_Y + 10);
    roll.cubicTo(X + 2, NECK_Y + 60, X + 8, NECK_Y + 150, X + 4, NECK_Y + 250);
    notch.moveTo(X - 10, NECK_Y + 38);
    notch.lineTo(X + 12, NECK_Y + 66);
    notch.lineTo(X + 4, NECK_Y + 96);
    notch.lineTo(X - 6, NECK_Y + 90);
    notch.close();
    // A button at the waist, seen edge-on from the side (art fix 2026-10-16:
    // drawn face-on it read as an unexplained ring on the jacket's edge), and
    // a pocket's welt below it.
    button.addRRect(Skia.RRectXY(Skia.XYWHRect(X + 5, NECK_Y + 293, 5, 14), 2, 2));
    welt.moveTo(X - 2, hem - 150);
    welt.lineTo(X - 70, hem - 156);
    // The shirt collar's wing at the throat.
    collar.moveTo(X - 40, NECK_Y - 18);
    collar.lineTo(X - 6, NECK_Y + 2);
    collar.lineTo(X - 20, NECK_Y + 26);
    collar.close();
    if (tie) {
      tieP.moveTo(X - 6, NECK_Y + 2);
      tieP.lineTo(X + 4, NECK_Y + 22);
      tieP.lineTo(X + 6, NECK_Y + 420);
      tieP.lineTo(X - 2, NECK_Y + 440);
      tieP.lineTo(X - 6, NECK_Y + 418);
      tieP.lineTo(X - 6, NECK_Y + 22);
      tieP.close();
    }
  } else {
    // From above: the two lapels either side of the shirt front, open at the
    // collar (a V), lying on the chest's front face.
    for (const s of [-1, 1]) {
      body.moveTo(X - 40, s * 70);
      body.lineTo(X + 6, s * 30);
      body.lineTo(X + 4, s * 150);
      body.lineTo(X - 50, s * 196);
      body.close();
      roll.moveTo(X + 6, s * 30);
      roll.lineTo(X + 4, s * 150);
    }
    collar.addRRect(Skia.RRectXY(Skia.XYWHRect(X - 46, -36, 34, 72), 12, 12));
    if (tie) tieP.addRRect(Skia.RRectXY(Skia.XYWHRect(X - 4, -18, 10, 36), 4, 4));
  }
  return { body: body.build(), roll: roll.build(), tieP: tieP.build(), collar: collar.build(), notch: notch.build(), button: button.build(), welt: welt.build() };
}

/** A jacket (and a tie) over the shared figure's shirt, on its chest. */
export function Jacket({ view, standing = true, tie = false }: { view: ViewId; standing?: boolean; tie?: boolean }) {
  const p = useMemo(() => jacketPaths(view, standing, tie), [view, standing, tie]);
  // From above the lapels lie flat on the chest's front: the figure's own
  // shoulders read better without them (drawn from the side only).
  if (view === 'top') return null;
  const b = p.body.getBounds();
  return (
    <Group>
      <Path path={p.body}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={JACKET} positions={[0, 0.3, 0.7, 1]} />
      </Path>
      <Path path={p.body} style="stroke" strokeWidth={2.2} color="#0b0c0f" />
      <Path path={p.collar} color="#d9dde4" />
      <Path path={p.collar} style="stroke" strokeWidth={1.6} color="#7d838e" />
      <Path path={p.notch} color="#2b2d33" />
      <Path path={p.notch} style="stroke" strokeWidth={1.6} color="#0b0c0f" />
      <Path path={p.welt} style="stroke" strokeWidth={2.4} color="#101114" opacity={0.8} />
      <Path path={p.button} color="#2b2d33" />
      <Path path={p.button} style="stroke" strokeWidth={1} color="#0b0c0f" />
      <Path path={p.roll} style="stroke" strokeWidth={2.4} color="#0e0f12" opacity={0.85} />
      <Group transform={[{ translateX: -1.4 }, { translateY: -1.4 }]}>
        <Path path={p.roll} style="stroke" strokeWidth={1.2} color="#c3c8d2" opacity={0.4} />
      </Group>
      {tie ? (
        <>
          <Path path={p.tieP}>
            <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + 20, b.y + 300)} colors={['#7a3b3b', '#4d2222']} />
          </Path>
          <Path path={p.tieP} style="stroke" strokeWidth={1.4} color="#1d0c0c" />
        </>
      ) : null}
    </Group>
  );
}

/* ── the clip, the cable, the pack ── */

/** A lavalier's spring clip on a garment edge at `grip` (side: upright; from
 *  above: a small block on the chest). */
export function LavClip({ view, grip }: { view: ViewId; grip: Vec3 }) {
  const p = useMemo(() => {
    const body = Skia.PathBuilder.Make();
    const jaw = Skia.PathBuilder.Make();
    const u = grip.x;
    const v = vOf(view, grip);
    body.addRRect(Skia.RRectXY(Skia.XYWHRect(u - 3, v - 10, 7, 20), 2, 2));
    jaw.moveTo(u - 3, v - 10);
    jaw.lineTo(u - 6, v - 4);
    jaw.lineTo(u - 3, v + 2);
    return { body: body.build(), jaw: jaw.build() };
  }, [view, grip]);
  return (
    <Group>
      <Path path={p.body} color="#2a2c31" />
      <Path path={p.body} style="stroke" strokeWidth={1} color="#9aa0aa" />
      <Path path={p.jaw} style="stroke" strokeWidth={1.4} color="#b9bec8" />
    </Group>
  );
}

/**
 * The lav's cable from the capsule's tail `from` (side view): the broadcast
 * loop just under the clip, down the shirt (dashed: under the shirt), the
 * secondary loop with its tape strip, the belt, and round the waist to the
 * pack at `pack`. `taut` draws the loops pulled out — the move has used
 * their spare cable — and `tug` marks a pull reaching the capsule. `loops.spent`:
 * the secondary loop's spare is used, so it runs straight and the pull rests on
 * its tape, which stays drawn with a tug mark beside it.
 */
export function LavCable({ view, from, pack, loops, taut = false, tug = false, standing = true, dx = 0 }: { view: ViewId; from: Vec3; pack: Vec3; loops: { broadcast: boolean; secondary: boolean; spent?: boolean }; taut?: boolean; tug?: boolean; standing?: boolean; /** (figure V2) the shirt's front this far from the old figure's: the cable runs down it */ dx?: number }) {
  const p = useMemo(() => {
    const out = Skia.PathBuilder.Make();
    const under = Skia.PathBuilder.Make();
    const secondary = Skia.PathBuilder.Make();
    const tape = Skia.PathBuilder.Make();
    const pull = Skia.PathBuilder.Make();
    // (the path code is also read on its own by the cable tests, where `dx` is not in scope: 0 there)
    const X = CHEST_X + 3 + (typeof dx === 'number' ? dx : 0);
    const belt = NECK_Y + (standing ? 520 : 470);
    const secY = NECK_Y + 300;
    if (view === 'side') {
      const u0 = from.x;
      const v0 = from.y;
      // Out of the capsule's tail, down past the clip.
      out.moveTo(u0, v0);
      out.lineTo(u0 - 1, v0 + 26);
      if (loops.broadcast && !taut) {
        // A small loop close under the clip, then in at the next button. Drawn
        // to read at phone size, yet it hugs the chest: no loop a hand can
        // catch. The dashes start below it, so its middle stays open.
        out.cubicTo(u0 + 50, v0 + 58, u0 + 46, v0 + 134, u0 + 6, v0 + 130);
        out.cubicTo(u0 - 26, v0 + 126, u0 - 22, v0 + 48, X - 2, v0 + 52);
        under.moveTo(X - 2, v0 + 131);
      } else {
        out.lineTo(X - 2, v0 + 46);
        // Under the shirt: down the chest.
        under.moveTo(X - 2, v0 + 52);
      }
      if (loops.secondary && !taut) {
        // Under the shirt too, so it lies inside the body's outline.
        under.lineTo(X - 4, secY - 34);
        secondary.moveTo(X - 4, secY - 34);
        if (loops.spent) {
          secondary.lineTo(X - 8, secY + 60);
          pull.moveTo(X + 22, secY - 62);
          pull.lineTo(X + 22, secY - 12);
          pull.moveTo(X + 14, secY - 22);
          pull.lineTo(X + 22, secY - 10);
          pull.lineTo(X + 30, secY - 22);
        } else {
          secondary.cubicTo(X + 10, secY - 22, X + 8, secY + 62, X - 8, secY + 60);
          secondary.cubicTo(X - 66, secY + 58, X - 64, secY - 26, X - 4, secY - 34);
        }
        tape.addRRect(Skia.RRectXY(Skia.XYWHRect(X - 42, secY - 54, 48, 24), 4, 4));
        under.moveTo(X - 8, secY + 60);
      } else {
        under.lineTo(X - 6, secY + 8);
      }
      under.lineTo(X - 10, belt - 10);
      // Round the waist to the pack at the back of the belt.
      // … and up into the input connector on the pack's top (BeltPack).
      under.cubicTo(X - 40, belt + 4, pack.x + 70, belt - 10, pack.x + 2, pack.y - BODY_DIMS.packH.mm / 2 - 7);
      if (tug) {
        pull.moveTo(u0 + 22, v0 + 40);
        pull.lineTo(u0 + 22, v0 + 90);
        pull.moveTo(u0 + 14, v0 + 80);
        pull.lineTo(u0 + 22, v0 + 92);
        pull.lineTo(u0 + 30, v0 + 80);
      }
    } else {
      // From above: the cable leaves the clip and runs round the side of the
      // waist to the pack (under the jacket: dashed).
      out.moveTo(from.x, from.z);
      out.lineTo(from.x - 4, from.z + 4);
      under.moveTo(from.x - 4, from.z + 4);
      under.cubicTo(CHEST_X - 40, -180, pack.x + 60, -220, pack.x, pack.z);
    }
    return { out: out.build(), under: under.build(), secondary: secondary.build(), tape: tape.build(), pull: pull.build() };
  }, [view, from, pack, loops.broadcast, loops.secondary, loops.spent, taut, tug, standing, dx]);
  return (
    <Group>
      <Path path={p.out} style="stroke" strokeWidth={6.6} strokeCap="round" strokeJoin="round" color="#08090b" />
      <Path path={p.out} style="stroke" strokeWidth={4.2} strokeCap="round" strokeJoin="round" color={taut ? RED : CABLE_INK} />
      <Path path={p.under} style="stroke" strokeWidth={2.4} strokeCap="round" strokeJoin="round" color={taut ? RED : '#8a8f99'} opacity={0.75}>
        <DashPathEffect intervals={[7, 6]} />
      </Path>
      <Path path={p.secondary} style="stroke" strokeWidth={7} color="#08090b">
        <DashPathEffect intervals={[11, 5]} />
      </Path>
      <Path path={p.secondary} style="stroke" strokeWidth={4.2} color={CABLE_INK}>
        <DashPathEffect intervals={[11, 5]} />
      </Path>
      <Path path={p.tape} color="#c9b98f" opacity={0.85} />
      {view === 'side' ? <Path path={p.pull} style="stroke" strokeWidth={3} strokeCap="round" strokeJoin="round" color={RED} /> : null}
    </Group>
  );
}

/*
 * A bodypack transmitter (real dimensions, mm — BODY_DIMS: 64 wide × 86 tall
 * × 22 deep): worn upright on the back of the belt, its spring belt clip on
 * the face against the body; on its top the locking mic-input connector
 * (where the lav cable arrives) and the whip antenna, about 110 mm, standing
 * up beside it; a small status LED.
 */
/** A bodypack transmitter on the back of the belt, its antenna up. */
/**
 * (FrontBoom3, review 2026-11-24: "the bodypack floats in empty space off the talker's back") from above, the pack
 * drawn ON the belt at the back of the person as the new figure draws them: moved in along x until its body side
 * lies a few mm inside the torso's outline at the pack's own z (drawing only: the lav, its lead and every measured
 * point unchanged).
 */
export function packOnTop(at: Vec3, pose: PlayerPose, who: CastMember, opts: PersonTopOpts = {}): Vec3 {
  const plan = personTopPlan(pose, who, opts);
  const torso = topPaths(plan).torso;
  const D = BODY_DIMS.packD.mm;
  const dir = pose.neck.u > at.x ? 1 : -1;
  // (the pack's body side; scanned toward the neck until it is inside the torso)
  for (let k = 0; k < 400; k += 2) {
    const face = at.x + dir * (D / 2 + k);
    if (torso.contains(face, at.z)) return { ...at, x: at.x + dir * (k + 10) };
  }
  return at;
}

export function BeltPack({ view, at: at0, on }: { view: ViewId; at: Vec3; /** (from above) the person it is worn by: the pack drawn on their belt (packOnTop) */ on?: { pose: PlayerPose; who: CastMember; opts?: PersonTopOpts } }) {
  const at = useMemo(() => (view === 'top' && on ? packOnTop(at0, on.pose, on.who, on.opts) : at0), [view, at0, on]);
  const p = useMemo(() => {
    const box = Skia.PathBuilder.Make();
    const ant = Skia.PathBuilder.Make();
    const clip = Skia.PathBuilder.Make();
    const jack = Skia.PathBuilder.Make();
    const W = BODY_DIMS.packW.mm;
    const H = BODY_DIMS.packH.mm;
    const D = BODY_DIMS.packD.mm;
    if (view === 'side') {
      const top = at.y - H / 2;
      box.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x - D / 2, top, D, H), 5, 5));
      // The clip on the body side (+x), from the top down most of the pack.
      clip.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x + D / 2, top + 4, 3, H * 0.72), 1.5, 1.5));
      jack.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x - 2, top - 7, 9, 7), 2, 2));
      ant.moveTo(at.x - D / 2 + 5, top);
      ant.lineTo(at.x - D / 2 + 5, top - 110);
    } else {
      box.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x - D / 2, at.z - W / 2, D, W), 4, 4));
      clip.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x + D / 2, at.z - W * 0.3, 3, W * 0.6), 1.5, 1.5));
      jack.addCircle(at.x + 2, at.z + W * 0.22, 4.5);
      ant.addCircle(at.x - D / 2 + 5, at.z - W * 0.3, 3);
    }
    return { box: box.build(), ant: ant.build(), clip: clip.build(), jack: jack.build() };
  }, [view, at]);
  const b = p.box.getBounds();
  return (
    <Group>
      {view === 'side' ? (
        <>
          <Path path={p.ant} style="stroke" strokeWidth={4.2} strokeCap="round" color="#060607" />
          <Path path={p.ant} style="stroke" strokeWidth={2.6} strokeCap="round" color="#2a2c31" />
        </>
      ) : null}
      <Group transform={[{ translateX: -3 }, { translateY: 4 }]}>
        <Path path={p.box} color="#000" opacity={0.35}>
          <BlurMask blur={5} style="normal" />
        </Path>
      </Group>
      <Path path={p.clip} color="#8a8f99" />
      <Path path={p.box}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={['#5a5e68', '#2c2e34', '#15161a']} />
      </Path>
      <Path path={p.box} style="stroke" strokeWidth={1.4} color="#08080a" />
      <Path path={p.jack} color="#9aa0aa" />
      <Path path={p.jack} style="stroke" strokeWidth={1} color="#08080a" />
      {view === 'top' ? <Path path={p.ant} color="#2a2c31" /> : null}
    </Group>
  );
}

/** One layer of shirt over a concealed capsule at `at` (side view). */
export function FabricOver({ view, at }: { view: ViewId; at: Vec3 }) {
  const p = useMemo(() => {
    const panel = Skia.PathBuilder.Make();
    const seam = Skia.PathBuilder.Make();
    if (view === 'side') {
      panel.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x - 6, at.y - 34, 16, 70), 6, 6));
      seam.moveTo(at.x + 8, at.y - 30);
      seam.lineTo(at.x + 8, at.y + 32);
    } else {
      panel.addRRect(Skia.RRectXY(Skia.XYWHRect(at.x - 6, at.z - 30, 16, 60), 6, 6));
    }
    return { panel: panel.build(), seam: seam.build() };
  }, [view, at]);
  const b = p.panel.getBounds();
  return (
    <Group>
      <Path path={p.panel} opacity={0.94}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={['#76839e', '#55617b', '#3a4357']} />
      </Path>
      <Path path={p.seam} style="stroke" strokeWidth={1.2} color="#c3cde2" opacity={0.5}>
        <DashPathEffect intervals={[3, 3]} />
      </Path>
    </Group>
  );
}

/* ── the headset ── */

/** The headset's frame: a hook over the near ear and a thin boom along the
 *  cheek to `capsule` (frame V, the head facing ahead — wrap it in the
 *  head's turn to turn it). */
export function HeadsetFrame({ view, capsule, ear }: { view: ViewId; capsule: Vec3; /** (figure V2) the ear as the new head draws it (drawing only; the capsule stays) */ ear?: { side: { x: number; y: number }; top: { x: number; z: number } } }) {
  const p = useMemo(() => {
    const EAR = ear ? { x: view === 'side' ? ear.side.x : ear.top.x, y: ear.side.y } : EAR0;
    const EAR_HALF = ear ? ear.top.z : EAR_HALF0;
    const hook = Skia.PathBuilder.Make();
    const boom = Skia.PathBuilder.Make();
    if (view === 'side') {
      // The hook curls over and behind the ear.
      hook.moveTo(EAR.x + 18, EAR.y - 30);
      hook.cubicTo(EAR.x + 6, EAR.y - 62, EAR.x - 40, EAR.y - 50, EAR.x - 38, EAR.y + 2);
      hook.cubicTo(EAR.x - 36, EAR.y + 36, EAR.x - 14, EAR.y + 50, EAR.x - 6, EAR.y + 44);
      // The boom from the front of the hook along the cheek to the capsule.
      boom.moveTo(EAR.x + 18, EAR.y - 30);
      boom.cubicTo(EAR.x + 60, EAR.y - 10, capsule.x - 70, capsule.y + 10, capsule.x - 8, capsule.y);
    } else {
      hook.addOval(Skia.XYWHRect(EAR.x - 30, EAR_HALF - 10, 52, 24), false, 1);
      boom.moveTo(EAR.x + 18, EAR_HALF + 6);
      boom.cubicTo(HEAD_C.x + 60, EAR_HALF + 4, capsule.x - 30, capsule.z + 22, capsule.x - 8, capsule.z);
    }
    return { hook: hook.build(), boom: boom.build() };
  }, [view, capsule, ear]);
  return (
    <Group>
      <Path path={p.hook} style="stroke" strokeWidth={9} strokeCap="round" color="#0a0b0d" />
      <Path path={p.hook} style="stroke" strokeWidth={6} strokeCap="round" color="#3a3d45" />
      <Path path={p.boom} style="stroke" strokeWidth={5} strokeCap="round" color="#0a0b0d" />
      <Path path={p.boom} style="stroke" strokeWidth={3} strokeCap="round" color="#5a5e68" />
      <Group transform={[{ translateX: -0.8 }, { translateY: -1 }]}>
        <Path path={p.boom} style="stroke" strokeWidth={1} strokeCap="round" color="#d4d8e0" opacity={0.5} />
      </Group>
    </Group>
  );
}

/* ── the breath ── */

/** The plosive air jet straight out of the lips: a cone of BREATH_JET's
 *  half-angle and reach (a simplified picture), faint amber, dashed edges. */
export function BreathJet({ view, hit = false }: { view: ViewId; hit?: boolean }) {
  const p = useMemo(() => {
    const cone = Skia.PathBuilder.Make();
    const edges = Skia.PathBuilder.Make();
    const a = BREATH_JET.halfDeg * DEG;
    const r = BREATH_JET.reach;
    cone.moveTo(0, 0);
    cone.lineTo(r * Math.cos(a), -r * Math.sin(a));
    cone.lineTo(r, 0);
    cone.lineTo(r * Math.cos(a), r * Math.sin(a));
    cone.close();
    edges.moveTo(r * Math.cos(a), -r * Math.sin(a));
    edges.lineTo(0, 0);
    edges.lineTo(r * Math.cos(a), r * Math.sin(a));
    void view;
    return { cone: cone.build(), edges: edges.build() };
  }, [view]);
  return (
    <Group>
      <Path path={p.cone} color={hit ? RED : AMBER} opacity={hit ? 0.16 : 0.1} />
      <Path path={p.edges} style="stroke" strokeWidth={2.4} color={hit ? RED : AMBER} opacity={0.7}>
        <DashPathEffect intervals={[8, 6]} />
      </Path>
    </Group>
  );
}

/* ── a standing presenter ── */

const SIDE_HEADLESS = { ...SINGER_SIDE, head: { ...SINGER_SIDE.head, r: 1 } };
const TOP_HEADLESS = { ...SINGER_TOP, head: { ...SINGER_TOP.head, r: 1 } };

/** The voice family's standing figure in a jacket, the bodypack on the back
 *  of the belt (frame V). `headless` leaves the head off (a step draws it
 *  turned); `pack` false hides the pack. */
export function StandingPresenter({ view, headless = false, pack = true, tie = false, v2 = false, who = 'presenter' }: { view: ViewId; headless?: boolean; pack?: boolean; tie?: boolean; /** (figure V2, wave 4) the new look: the presenter in their own jacket (a lesson passes it for all its figures or none) */ v2?: boolean; who?: RoleKey }) {
  const pose = view === 'side' ? SIDE_HEADLESS : TOP_HEADLESS;
  const at = packAt(true);
  if (v2) {
    const person = castFor(who);
    return (
      <Group>
        {pack && view === 'side' ? <BeltPack view="side" at={at} /> : null}
        {view === 'side' ? (
          <Group>
            <PersonSideV2 pose={SINGER_SIDE} who={person} opts={PRESENTER_OPTS} part={headless ? 'headless' : 'all'} />
            {headless ? null : <Path path={PRESENTER_MOUTH} color="#24170f" opacity={0.92} />}
          </Group>
        ) : (
          <PersonTopV2 pose={SINGER_TOP} who={person} opts={PRESENTER_TOP_OPTS} head={headless ? 'none' : 'show'} />
        )}
        {pack && view === 'top' ? <BeltPack view="top" at={at} on={{ pose: SINGER_TOP, who: person, opts: PRESENTER_TOP_OPTS }} /> : null}
      </Group>
    );
  }
  return (
    <Group>
      {pack && view === 'side' ? <BeltPack view="side" at={at} /> : null}
      {headless ? (
        <Group>
          <PlayerBehind pose={pose} />
          <PlayerInFront pose={pose} hands={view === 'side'} />
        </Group>
      ) : (
        <VoiceFigure view={view} variant="studio" />
      )}
      <Jacket view={view} standing tie={tie} />
      {pack && view === 'top' ? <BeltPack view="top" at={at} /> : null}
    </Group>
  );
}

/** (figure V2) the standing presenter drawn new: the mouth on the lip point, the hands at rest, the jacket. */
const PRESENTER_OPTS = { lip: { u: 0, v: 0 }, rest: 'restSide' as const, jacket: true };
const PRESENTER_TOP_OPTS: PersonTopOpts = { jacket: true };
/** Between the lips (side): the small dark lens the standing figure has. */
const PRESENTER_MOUTH = (() => {
  const q = Skia.PathBuilder.Make();
  q.moveTo(1.5, -2.5);
  q.cubicTo(-4, -4.5, -11, -3.5, -14, 0);
  q.cubicTo(-11, 3.5, -4, 4.5, 1.5, 2.5);
  q.close();
  return q.build();
})();

/* ── the wearer in each move ── */

/** The near side of a turn at the waist (toward the viewer): a band round the
 *  body, its arrow running to the back. */
function WaistTurn() {
  const p = useMemo(() => {
    const cx = -105;
    const cy = NECK_Y + 408;
    const rx = 150;
    const ry = 40;
    const end = 150 * DEG;
    const tip = { u: cx + rx * Math.cos(end), v: cy + ry * Math.sin(end) };
    const th = Math.atan2(ry * Math.cos(end), -rx * Math.sin(end));
    const band = Skia.PathBuilder.Make();
    band.addArc(Skia.XYWHRect(cx - rx, cy - ry, rx * 2, ry * 2), 20, 130);
    const head = Skia.PathBuilder.Make();
    head.moveTo(tip.u - 36 * Math.cos(th - 0.5), tip.v - 36 * Math.sin(th - 0.5));
    head.lineTo(tip.u, tip.v);
    head.lineTo(tip.u - 36 * Math.cos(th + 0.5), tip.v - 36 * Math.sin(th + 0.5));
    return { band: band.build(), head: head.build() };
  }, []);
  return (
    <Group>
      <Path path={p.band} style="stroke" strokeWidth={11} strokeCap="round" color="#08090b" />
      <Path path={p.head} style="stroke" strokeWidth={11} strokeCap="round" strokeJoin="round" color="#08090b" />
      <Path path={p.band} style="stroke" strokeWidth={7} strokeCap="round" color="#e8eaee" />
      <Path path={p.head} style="stroke" strokeWidth={7} strokeCap="round" strokeJoin="round" color="#e8eaee" />
    </Group>
  );
}

/** The wearer in profile in one move of THE LOOPS (MOVE_POSES), jacket on, the
 *  near arm over it. The pack is the step's own drawing. */
export function MovePresenter({ move, v2 = false, who = 'presenter' }: { move: MoveId; /** (figure V2, wave 4) the presenter drawn new, in their jacket */ v2?: boolean; who?: RoleKey }) {
  const pose = MOVE_POSES[move];
  const seated = pose.posture === 'seated';
  if (v2)
    return (
      <Group>
        {seated ? <StudioChair view="side" t={HOST} /> : null}
        {/* (hands that hold nothing: hanging at rest; seated or held out, lying palm-down — on the thighs, in the air) */}
        <PersonSideV2 pose={pose} who={castFor(who)} opts={{ lip: { u: 0, v: 0 }, rest: move === 'sit' || move === 'gesture' ? 'restFlat' : 'restSide', jacket: true, ...(seated ? { seatV: SEAT_Y } : {}) }} />
        <Path path={PRESENTER_MOUTH} color="#24170f" opacity={0.92} />
        {move === 'turn' ? <WaistTurn /> : null}
      </Group>
    );
  return <MovePresenterOld move={move} />;
}
/** The look before the roll-out (its own component: hooks never follow a return). */
function MovePresenterOld({ move }: { move: MoveId }) {
  const pose = MOVE_POSES[move];
  const seated = pose.posture === 'seated';
  const mouth = useMemo(() => {
    // Between the lips: the small dark lens the standing figure has (VoiceFigure).
    const q = Skia.PathBuilder.Make();
    q.moveTo(1.5, -2.5);
    q.cubicTo(-4, -4.5, -11, -3.5, -14, 0);
    q.cubicTo(-11, 3.5, -4, 4.5, 1.5, 2.5);
    q.close();
    return q.build();
  }, []);
  return (
    <Group>
      {seated ? <StudioChair view="side" t={HOST} /> : null}
      <PlayerBehind pose={pose} />
      <Jacket view="side" standing={!seated} />
      <PlayerInFront pose={pose} />
      <Path path={mouth} color="#24170f" opacity={0.92} />
      {move === 'turn' ? <WaistTurn /> : null}
    </Group>
  );
}
