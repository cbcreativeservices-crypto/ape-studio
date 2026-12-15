/**
 * Lesson 8 drawing — HOW IT LOOKS: the route from the stage door to the truck
 * (Skia, static) with its words over it and the KEY in the same frame. The
 * lanes and the downhill path are named on their own for the walk (ZONES).
 * People are position marks standing clear (no body). No motion, no sound.
 *
 * Art pass 2026-12-01 (the Kick Drum standard): a steel stage door with its
 * kick plate and push bar; the corridor between its walls; the road case
 * with its extrusion flagged red and its four casters (the questionable one
 * ringed); a concrete dock with painted lanes (pedestrian lane in green with
 * its edge lines, lift-truck lane in orange with direction chevrons); a
 * counterbalance lift truck with its mast, forks and overhead guard; the
 * dock edge's yellow-and-black stripe, its steel angle and rubber bumpers
 * over the drop to the yard; a cleated ramp up to the box truck's rear.
 *
 * Built ONCE (owner answer F2, 2026-12-15; the Lesson 1 technique, code audit
 * S-C-006): the drawing never changes, yet a tap on any card choice or quick
 * check re-rendered the page and rebuilt all of it. Now the figure is
 * memoised (its props are the lesson's own constants, so a tap no longer
 * reaches it) and the scene is one element made once. Performance only:
 * nothing drawn has changed.
 */
import { memo } from 'react';
import { Group, Line, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { Body, Shadow } from '../../../grounding/art/sharedB/finish';
import { SA_INK } from '../sharedA/ink';
import { ArrowHead, PersonMark, Run, ZoneAnchors } from '../sharedA/parts';
import { CasterTop, DockEdge, FloorLane, LiftTruck, RampTop, RoadCase, Room, TruckTop } from '../sharedA/objects';
import {
  AREA, BAD_CASTER, BOX, CASE, CASTERS, CORRIDOR, CREW, DOCK, DOCK_EDGE_Y, DOWNHILL, FORKS, KEY_SWATCHES, LABELS, LIFT_TRUCK, OPERATOR, PED_LANE, RAMP, SLOPE, STAGE_DOOR, TRUCK, TRUCK_LANE, YARD, ZONES,
} from './geometry';

/** The stage door, closed in its frame: a steel leaf (the KEY's door gray),
 *  its hinge knuckles, the kick plate and the push bar on the corridor side. */
function StageDoor() {
  const b = STAGE_DOOR;
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h)} colors={['#4a4e57', '#2a2d35', '#1b1d22']} />
      </Rect>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={0.9} color="#9a9faa" />
      {[0.1, 0.5, 0.9].map((t) => (
        <Rect key={t} x={b.x - 0.6} y={b.y + b.h * t - 1} width={2} height={2} color="#c9ccd2" />
      ))}
      <Rect x={b.x + b.w - 2.4} y={b.y + b.h * 0.16} width={1.4} height={b.h * 0.68} color="#d7dbe2" />
      <Rect x={b.x + 1.4} y={b.y + 2} width={1.6} height={b.h - 4} color="rgba(255,255,255,0.08)" />
    </Group>
  );
}

/** The corridor floor between its two walls. */
function Corridor() {
  const b = CORRIDOR;
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.3, b.y + b.h)} colors={['#20242c', '#1b1e25', '#171a20']} />
      </Rect>
      {[b.y - 1.6, b.y + b.h + 1.6].map((y) => (
        <Group key={y}>
          <Line p1={vec(b.x - 8, y)} p2={vec(b.x + b.w, y)} color="#3a3d45" strokeWidth={3.2} />
          <Line p1={vec(b.x - 8, y - 1.2)} p2={vec(b.x + b.w, y - 1.2)} color="rgba(255,255,255,0.14)" strokeWidth={0.6} />
        </Group>
      ))}
    </Group>
  );
}

/** The yard below the dock: dark asphalt with its worn parking paint. */
function Yard() {
  const b = YARD;
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.3, b.y + b.h)} colors={['#0f1013', '#0b0c0f', '#08090b']} />
      </Rect>
      {[b.x + 168, b.x + 204].map((x) => (
        <Line key={x} p1={vec(x, b.y + 30)} p2={vec(x, b.y + b.h - 6)} color="rgba(230,230,220,0.18)" strokeWidth={1.4} />
      ))}
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={0.6} color="#24262c" />
    </Group>
  );
}

function Drawing() {
  return (
    <Group>
      <Room b={AREA} wall={3} floor="concrete" />
      <Yard />
      {/* stage door and corridor, with the case and its casters */}
      <Corridor />
      <StageDoor />
      <RoadCase b={CASE} edge={SA_INK.stop} plate={false} />
      {CASTERS.map((c, i) => (
        <CasterTop key={i} x={c.x} y={c.y} r={2.2} />
      ))}
      <CasterTop x={BAD_CASTER.x} y={BAD_CASTER.y} r={2.2} flag={SA_INK.stop} />
      {/* the dock: a raised concrete slab, its two painted lanes and its edge */}
      <Shadow x={DOCK.x} y={DOCK.y} w={DOCK.w} h={DOCK.h} r={2} blur={3} dx={1.5} dy={3} opacity={0.6} />
      <Body x={DOCK.x} y={DOCK.y} w={DOCK.w} h={DOCK.h} r={2} ramp={['#24272e', '#1c1e23', '#17191d', '#131418']} outline={SA_INK.floorEdge} shadow={false} />
      <FloorLane b={PED_LANE} color={SA_INK.ok} fill="rgba(91,255,133,0.10)" />
      <FloorLane b={TRUCK_LANE} color={SA_INK.vehicle} fill={SA_INK.vehicleFill} chevrons={4} dir={1} />
      <LiftTruck b={LIFT_TRUCK} forks={FORKS} />
      <PersonMark x={OPERATOR.x} y={OPERATOR.y} color={SA_INK.lead} />
      <DockEdge x0={DOCK.x} x1={DOCK.x + DOCK.w} y={DOCK_EDGE_Y} bumpers={[150, 222]} />
      {/* the ramp (rising to the truck) and the truck's rear at the top of it */}
      <TruckTop b={TRUCK} rear="l" cab={false} />
      <RampTop b={RAMP} up="r" />
      <Path path={`M${SLOPE.x0} ${SLOPE.y} H${SLOPE.x1 - 4}`} style="stroke" strokeWidth={3.4} color="rgba(0,0,0,0.6)" />
      <Path path={`M${SLOPE.x0} ${SLOPE.y} H${SLOPE.x1 - 4}`} style="stroke" strokeWidth={2.2} color={SA_INK.grip} />
      <ArrowHead x={SLOPE.x1} y={SLOPE.y} dx={1} dy={0} color={SA_INK.grip} />
      {/* the downhill path of a rolling case */}
      <Run d={`M${DOWNHILL.x0} ${DOWNHILL.y} H${DOWNHILL.x1 + 6}`} color={SA_INK.stop} w={2} dash />
      <ArrowHead x={DOWNHILL.x1} y={DOWNHILL.y} dx={-1} dy={0} color={SA_INK.stop} />
      {/* crew, standing clear */}
      {CREW.map((p, i) => (
        <PersonMark key={i} x={p.x} y={p.y} color={SA_INK.crew} />
      ))}
    </Group>
  );
}

/** The static scene, made once and handed to every draw (React skips an
 *  element it has already rendered). */
const DRAWING = <Drawing />;
const drawScene = () => DRAWING;

export const DockRouteFigure = memo(function DockRouteFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="sa.08.map"
      keyAnchor="sa.08.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={drawScene}
      overlay={(k) => (
        <>
          <ZoneAnchors zones={ZONES} k={k} />
          <FigWords>
            <FigLabels labels={LABELS} k={k} />
          </FigWords>
        </>
      )}
    />
  );
});
