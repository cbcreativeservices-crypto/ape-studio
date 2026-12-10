/**
 * THE BOUNDARY AND PLANT TOOLS, drawn (boundary.ts). Built once by group 2
 * (lab7-g5). Static Skia, millimetres, lit from the upper left.
 *
 *   BoundarySection  a section through a hard floor: the capsule `h` above it
 *                    (a small condenser on a low clamp) or AT it (a boundary
 *                    plate lying on the floor), the source point, the direct
 *                    path (blue), the reflected path through its bounce point
 *                    (amber) and the source's image below the floor (dashed)
 *                    — u along the floor, v = −height (up the screen).
 *   PlantSection     a structure (a padded support post) with an airborne
 *                    mic on an isolated mount or a rigid clamp, or a contact
 *                    sensor on it; the vibration path from an impact drawn as
 *                    a wave along the structure — reaching the capsule through
 *                    a rigid clamp, stopped at the suspension.
 */
import { useMemo } from 'react';
import { Circle, DashPathEffect, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { MikingMicArt } from '../../../../../../features/lab/micDrawings';
import { ShockMountArt } from '../fieldmics/FieldMicArt';
// (figure V2, wave 7 of D78: the clapper is a cast member in the approved side view, the hands as a real clap)
import { ClapperV2 } from '../figureV2/clapV2';
import { castFor } from '../figureV2/cast';
import { sidePose, standing } from '../foley/performer.ts';
import { v3 } from '../foley/frameF.ts';
import { bouncePoint, type BoundaryGeom, type PlantMount } from './boundary.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = (): SkPath => Skia.Path.Make();
const AMBER = '#ffc64d';
const BLUE = '#8fbcff';
const RED = '#ff6b5e';

/** The floor slab under u0 … u1 (a hardwood court on its subfloor). */
function Floor({ u0, u1, px }: { u0: number; u1: number; px: number }) {
  const g = useMemo(() => {
    const slab = Skia.PathBuilder.Make();
    slab.addRect(Skia.XYWHRect(u0, 0, u1 - u0, 90));
    const boards = Skia.PathBuilder.Make();
    for (let u = u0 + 120; u < u1; u += 380) {
      boards.moveTo(u, 0);
      boards.lineTo(u, 34);
    }
    const sub = Skia.PathBuilder.Make();
    sub.addRect(Skia.XYWHRect(u0, 34, u1 - u0, 56));
    return { slab: slab.build(), boards: boards.build(), sub: sub.build() };
  }, [u0, u1]);
  return (
    <Group>
      <Path path={g.slab}>
        <LinearGradient start={vec(0, 0)} end={vec(0, 34)} colors={['#c08a52', '#8c5a2e']} />
      </Path>
      <Path path={g.sub} color="#2d2a26" />
      <Path path={g.boards} style="stroke" strokeWidth={Math.max(2, 1 * px)} color="#5a3a1c" opacity={0.6} />
      <Path path={g.slab} style="stroke" strokeWidth={1.2 * px} color="#0b0c0f" opacity={0.6} />
    </Group>
  );
}

/*
 * The person making the clap (fix pass 2026-10-16: the source was a bare
 * amber ring): the house standing figure, side view, authored facing +u
 * with the neck at the origin and both hands together 300 mm in front at
 * `hs` — drawn mirrored so they face the mic, the hands on the source point.
 */
export function clapPose(hs: number) {
  // Elbows bent and a little ahead of the hips, the forearms forward to the
  // hands meeting palm to palm in front of the body — a low, gentle clap at
  // the lesson's height; the weight on both feet, one a half step ahead.
  return sidePose(standing({ floorY: 0, x: 0, wrR: v3(310, -hs, 25), wrL: v3(300, -hs - 15, -25), elR: v3(70, -hs - 110, 175), elL: v3(60, -hs - 120, -175), kindR: 'rest', kindL: 'rest', stepR: 90, stepL: -60 }));
}
function Clapper({ x, hs }: { x: number; hs: number }) {
  const pose = useMemo(() => clapPose(hs), [hs]);
  return (
    // (the same place as before: the old figure was drawn mirrored about this line; the new one is the pose
    // mirrored point for point, facing the mic, so its light stays the approved upper-left light)
    <Group transform={[{ translateX: x + 300 }]}>
      <ClapperV2 pose={pose} who={castFor('sports.clapper')} />
    </Group>
  );
}

export function BoundarySection({ g, px, u0 = -900, u1, clapper = false }: { g: BoundaryGeom; px: number; u0?: number; u1?: number; /** Draw the person clapping at the source. */ clapper?: boolean }) {
  const end = u1 ?? g.x + 900;
  const b = bouncePoint(g);
  const rays = useMemo(() => {
    const direct = Skia.PathBuilder.Make();
    direct.moveTo(g.x, -g.hs);
    direct.lineTo(0, -g.h);
    const refl = Skia.PathBuilder.Make();
    refl.moveTo(g.x, -g.hs);
    refl.lineTo(b, 0);
    refl.lineTo(0, -g.h);
    const image = Skia.PathBuilder.Make();
    image.moveTo(b, 0);
    image.lineTo(g.x, g.hs);
    return { direct: direct.build(), refl: refl.build(), image: image.build() };
  }, [g.x, g.h, g.hs, b]);
  const atSurface = g.h <= 0.5;
  return (
    <Group>
      <Floor u0={u0} u1={end} px={px} />
      {/* The image source below the floor (the mirror picture). */}
      <Path path={rays.image} style="stroke" strokeWidth={1.4 * px} color={AMBER} opacity={0.45}>
        <DashPathEffect intervals={[5 * px, 5 * px]} />
      </Path>
      <Circle cx={g.x} cy={g.hs} r={6 * px} style="stroke" strokeWidth={1.4 * px} color={AMBER} opacity={0.5}>
        <DashPathEffect intervals={[3 * px, 3 * px]} />
      </Circle>
      <Path path={rays.refl} style="stroke" strokeWidth={2.2 * px} color={AMBER} opacity={atSurface ? 0.35 : 0.95} strokeJoin="round" />
      <Path path={rays.direct} style="stroke" strokeWidth={2.4 * px} color={BLUE} />
      {clapper ? <Clapper x={g.x} hs={g.hs} /> : null}
      {/* The source point: a ring at the clap's height (round the hands when the person is drawn). */}
      {/* (Round the hands, a wider thin ring that leaves them visible.) */}
      {clapper ? null : <Circle cx={g.x} cy={-g.hs} r={9 * px} color={AMBER} opacity={0.2} />}
      <Circle cx={g.x} cy={-g.hs} r={(clapper ? 15 : 9) * px} style="stroke" strokeWidth={(clapper ? 1.4 : 2) * px} color={AMBER} opacity={clapper ? 0.75 : 1} />
      {atSurface ? (
        // A boundary plate lying on the floor, its capsule at the surface.
        <Group transform={[{ translateX: -70 }, { translateY: -2 }, { rotate: -Math.PI / 2 }]}>
          <MikingMicArt art="boundary" r={10} len={140} cross={22} />
        </Group>
      ) : (
        <Group>
          {/* A low clamp stand rising from the floor to the capsule. */}
          <Path
            path={(() => {
              const p = Skia.PathBuilder.Make();
              p.moveTo(-60, -g.h);
              p.lineTo(-60, 0);
              p.moveTo(-140, 0);
              p.lineTo(20, 0);
              return p.build();
            })()}
            style="stroke"
            strokeWidth={14}
            strokeCap="round"
            color="#3a3d45"
          />
          <Group transform={[{ translateX: 0 }, { translateY: -g.h }, { rotate: Math.atan2(g.h - g.hs, g.x) + Math.PI / 2 }]}>
            <MikingMicArt art="sdc" r={10.5} len={104} />
          </Group>
        </Group>
      )}
    </Group>
  );
}

/** A padded support post (a structure), section, standing on the floor at u = 0. */
export function PlantSection({ mount, px, struck = true }: { mount: PlantMount; px: number; struck?: boolean }) {
  const g = useMemo(() => {
    const post = Skia.PathBuilder.Make();
    post.addRRect(Skia.RRectXY(Skia.XYWHRect(-90, -1800, 180, 1800), 18, 18));
    const pad = Skia.PathBuilder.Make();
    pad.addRRect(Skia.RRectXY(Skia.XYWHRect(-130, -1350, 260, 900), 60, 60));
    const base = Skia.PathBuilder.Make();
    base.addRect(Skia.XYWHRect(-420, -60, 840, 60));
    // The vibration from an impact high on the post, down the post, as a wave.
    const wave = Skia.PathBuilder.Make();
    const y0 = -1700;
    const y1 = mount === 'contact' ? -700 : -700;
    for (let i = 0; i <= 40; i++) {
      const y = y0 + ((y1 - y0) * i) / 40;
      const x = 105 + Math.sin(i * 1.4) * 18;
      if (i === 0) wave.moveTo(x, y);
      else wave.lineTo(x, y);
    }
    const clamp = Skia.PathBuilder.Make();
    clamp.addRRect(Skia.RRectXY(Skia.XYWHRect(90, -760, 120, 120), 12, 12));
    const arm = Skia.PathBuilder.Make();
    arm.moveTo(210, -700);
    arm.lineTo(mount === 'isolated' ? 330 : 360, -700);
    return { post: post.build(), pad: pad.build(), base: base.build(), wave: wave.build(), clamp: clamp.build(), arm: arm.build() };
  }, [mount]);
  const reaches = mount !== 'isolated';
  return (
    <Group>
      <Path path={g.base} color="#2a2b30" />
      <Path path={g.post}>
        <LinearGradient start={vec(-90, 0)} end={vec(90, 0)} colors={['#9aa0ab', '#5b5f69', '#2a2c32']} />
      </Path>
      <Path path={g.pad}>
        <LinearGradient start={vec(-130, -1350)} end={vec(130, -450)} colors={['#3d5a80', '#23344d']} />
      </Path>
      {struck ? (
        <Group>
          <Path path={g.wave} style="stroke" strokeWidth={2.4 * px} color={RED} opacity={0.9} />
          <Circle cx={105} cy={-1720} r={10 * px} style="stroke" strokeWidth={2 * px} color={RED} />
        </Group>
      ) : null}
      {mount === 'contact' ? (
        <Group>
          <Path
            path={(() => {
              const p = Skia.PathBuilder.Make();
              p.addRRect(Skia.RRectXY(Skia.XYWHRect(90, -730, 40, 60), 10, 10));
              return p.build();
            })()}
            color="#c9a24a"
          />
          <Path
            path={(() => {
              const p = Skia.PathBuilder.Make();
              p.moveTo(130, -700);
              p.cubicTo(260, -700, 300, -400, 420, -380);
              return p.build();
            })()}
            style="stroke"
            strokeWidth={8}
            strokeCap="round"
            color="#0b0c0f"
          />
        </Group>
      ) : (
        <Group>
          <Path path={g.clamp}>
            <LinearGradient start={vec(90, -760)} end={vec(210, -640)} colors={['#6b707b', '#30333a']} />
          </Path>
          <Path path={g.arm} style="stroke" strokeWidth={18} strokeCap="round" color="#3a3d45" />
          {mount === 'isolated' ? <ShockMountArt x={430} y={-700} r={14} angleDeg={0} /> : null}
          {/* A pale disc behind the small mic, so its dark body reads against the dark room. */}
          <Circle cx={mount === 'isolated' ? 470 : 430} cy={-700} r={95} color="#e8eef5" opacity={0.22} />
          <Group transform={[{ translateX: mount === 'isolated' ? 500 : 470 }, { translateY: -700 }, { rotate: -Math.PI / 2 + Math.PI }]}>
            <MikingMicArt art="sdc" r={10.5} len={104} />
          </Group>
          {/* Where the vibration goes: on into the capsule (rigid) or stopped (isolated). */}
          <Path
            path={(() => {
              const p = Skia.PathBuilder.Make();
              p.moveTo(212, -716);
              p.lineTo(reaches ? 440 : 360, -716);
              return p.build();
            })()}
            style="stroke"
            strokeWidth={2 * px}
            color={RED}
            opacity={reaches ? 0.9 : 0.4}
          >
            <DashPathEffect intervals={[4 * px, 4 * px]} />
          </Path>
        </Group>
      )}
    </Group>
  );
}
