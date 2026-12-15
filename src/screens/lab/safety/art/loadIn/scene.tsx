/**
 * Lesson 5 drawing — HOW IT LOOKS: the load-in map and the five equipment
 * cards (Skia, static), their words over them and the KEY in the same frame.
 * The masses are read from the lesson's own card titles. People are position
 * marks standing clear (no body). No motion, no sound.
 *
 * Art pass 2026-12-01 (the Kick Drum standard): a concrete floor; the box
 * truck; a cleated ramp; the corridor with its walls, a corner guard at the
 * tight corner and the door threshold saddle; the stage deck; a carpeted
 * riser with two real road cases; a platform cart (deck, push bar, casters)
 * and a hand truck (frame, nose plate, wheels); the cards as printed cards
 * with a drawn carry grip and drawn casters.
 *
 * Built ONCE (owner answer F2, 2026-12-15; the Lesson 1 technique, code audit
 * S-C-006): the drawing never changes, yet a tap on any card choice or quick
 * check re-rendered the page and rebuilt all of it. Now the figure is
 * memoised (its props are the lesson's own constants, so a tap no longer
 * reaches it) and the scene is one element made once. Performance only:
 * nothing drawn has changed.
 */
import { memo } from 'react';
import { Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { Body, Card, Recess, Shadow, mkP } from '../../../grounding/art/sharedB/finish';
import { SA_INK } from '../sharedA/ink';
import { ArrowHead, Block, PersonMark, Run, ZoneAnchors } from '../sharedA/parts';
import { CasterTop, RampTop, RoadCase, Room, StageDeck, TruckTop } from '../sharedA/objects';
import {
  BOX, CART, CORRIDOR, CREW, HAND_TRUCK, ITEMS, KEY_SWATCHES, LABELS, LEAD, MAP, NOTE_BOX, PINCH, RAMP, RISER, RISER_CASES, ROUTE, SET_DOWN, STAGE, THRESHOLD, TRUCK, ZONES,
  gripColor, itemBox, itemLabels, massOf,
} from './geometry';

/** The corridor: its floor (a lighter sealed concrete) and its walls. */
function Corridor() {
  const [a, b] = CORRIDOR;
  const wall = `M${a.x} ${a.y} H${b.x + b.w} V${b.y + b.h} M${a.x} ${a.y + a.h} H${b.x} V${b.y + b.h}`;
  return (
    <Group>
      {CORRIDOR.map((c, i) => (
        <Rect key={i} x={c.x} y={c.y} width={c.w} height={c.h}>
          <LinearGradient start={vec(c.x, c.y)} end={vec(c.x + c.w * 0.4, c.y + c.h)} colors={['#20242c', '#1b1e25', '#171a20']} />
        </Rect>
      ))}
      <Path path={mkP(wall)} style="stroke" strokeWidth={3.2} color="#30333a" />
      <Path path={mkP(wall)} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.16)" />
      {/* the corner guard (a steel angle) on the inside of the tight corner */}
      <Path path={mkP(`M${b.x - 5} ${a.y + a.h} H${b.x} V${a.y + a.h + 5}`)} style="stroke" strokeWidth={1.4} strokeCap="square" color="#b6bbc4" />
    </Group>
  );
}

/** The doorway with its threshold saddle (aluminum, ridged, its edge taped
 *  in the threshold warning color) and the two jamb stubs. */
function Threshold() {
  const x = 186;
  const y0 = 34;
  const y1 = 66;
  return (
    <Group>
      <Rect x={x - 3} y={30} width={6} height={4.5} color="#4a4e57" />
      <Rect x={x - 3} y={65.5} width={6} height={4.5} color="#4a4e57" />
      <Rect x={x - 2.6} y={y0} width={5.2} height={y1 - y0}>
        <LinearGradient start={vec(x - 2.6, 0)} end={vec(x + 2.6, 0)} colors={['#e3e6ec', '#b6bbc4', '#7c818b']} />
      </Rect>
      {[-1.2, 0, 1.2].map((d) => (
        <Line key={d} p1={vec(x + d, y0)} p2={vec(x + d, y1)} color="rgba(40,44,52,0.6)" strokeWidth={0.4} />
      ))}
      <Path path={mkP(THRESHOLD)} style="stroke" strokeWidth={1.4} color={SA_INK.warn} />
    </Group>
  );
}

/** A low riser in plan: gray carpeted deck, its bound edge and seams. */
function Riser() {
  const b = RISER;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={['#3d3528', '#2e281e', '#221d14', '#19150f']} outline="#5a4d33" />
      <Line p1={vec(b.x + b.w / 2, b.y + 1)} p2={vec(b.x + b.w / 2, b.y + b.h - 1)} color="rgba(0,0,0,0.6)" strokeWidth={0.5} />
      <RoundedRect x={b.x + 1.2} y={b.y + 1.2} width={b.w - 2.4} height={b.h - 2.4} r={1.5} style="stroke" strokeWidth={0.6} color="rgba(255,235,200,0.12)" />
    </Group>
  );
}

/** A platform cart in plan: a carpeted deck with its rub rails, the push
 *  bar at the left end and four casters showing at the corners. */
function Cart() {
  const b = CART;
  return (
    <Group>
      {[b.x + 5, b.x + b.w - 5].flatMap((x) => [b.y + 2, b.y + b.h - 2].map((y) => <CasterTop key={`${x}-${y}`} x={x} y={y} r={2} />))}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={['#454a54', '#2a2d35', '#23262c', '#1b1d22']} outline="#0b0c0f" />
      {[0.3, 0.5, 0.7].map((t) => (
        <Rect key={t} x={b.x + 6} y={b.y + b.h * t - 1} width={b.w - 9} height={2} color="#3a3e47" />
      ))}
      <RoundedRect x={b.x + 0.8} y={b.y + 0.8} width={b.w - 1.6} height={b.h - 1.6} r={1.6} style="stroke" strokeWidth={1.1} color="#c9ccd2" />
      {/* the push bar: a bent tube across the left end */}
      <Path path={mkP(`M${b.x + 3} ${b.y + 2} V${b.y + b.h - 2}`)} style="stroke" strokeWidth={2.4} strokeCap="round" color="#0b0c0f" />
      <Path path={mkP(`M${b.x + 3} ${b.y + 2} V${b.y + b.h - 2}`)} style="stroke" strokeWidth={1.6} strokeCap="round" color="#d7dbe2" />
    </Group>
  );
}

/** A hand truck in plan (lying along y, nose plate at the bottom): two frame
 *  rails, the cross bars, the grip loop at the top, the nose plate and the
 *  two wheels either side of the axle. */
function HandTruckTop() {
  const b = HAND_TRUCK;
  const rail = (x: number) => (
    <Group key={x}>
      <Line p1={vec(x, b.y + 2)} p2={vec(x, b.y + b.h - 6)} color="#0b0c0f" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(x, b.y + 2)} p2={vec(x, b.y + b.h - 6)} color="#c9ccd2" strokeWidth={1.5} strokeCap="round" />
    </Group>
  );
  return (
    <Group>
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={3} blur={2} opacity={0.45} />
      {/* the wheels, seen edge-on from above, outside the frame */}
      {[b.x - 2.4, b.x + b.w - 1.4].map((x) => (
        <RoundedRect key={x} x={x} y={b.y + b.h - 10} width={3.8} height={10} r={1.8}>
          <LinearGradient start={vec(x, 0)} end={vec(x + 3.8, 0)} colors={['#3a3d45', '#15161a', '#08090b']} />
        </RoundedRect>
      ))}
      {rail(b.x + 3)}
      {rail(b.x + b.w - 3)}
      {[0.3, 0.55].map((t) => (
        <Line key={t} p1={vec(b.x + 3, b.y + b.h * t)} p2={vec(b.x + b.w - 3, b.y + b.h * t)} color="#a9aeb7" strokeWidth={1} />
      ))}
      <Path path={mkP(`M${b.x + 3} ${b.y + 3} Q${b.x + b.w / 2} ${b.y - 2} ${b.x + b.w - 3} ${b.y + 3}`)} style="stroke" strokeWidth={1.6} color="#d7dbe2" />
      <Rect x={b.x + 0.5} y={b.y + b.h - 4.5} width={b.w - 1} height={4} color="#8d929c" />
      <Rect x={b.x + 0.5} y={b.y + b.h - 4.5} width={b.w - 1} height={4} style="stroke" strokeWidth={0.5} color="#1b1c20" />
      <Rect x={b.x + 0.5} y={b.y + b.h - 4.5} width={b.w - 1} height={1} color="rgba(255,255,255,0.4)" />
    </Group>
  );
}

/** A carry grip (a recessed spring handle) drawn in the card's grip color. */
function GripMark({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <Group>
      <Recess x={x - 1} y={y - 2} w={18} h={8} r={2.5} />
      <Path path={mkP(`M${x + 1} ${y + 3} Q${x + 8} ${y - 1.5} ${x + 15} ${y + 3}`)} style="stroke" strokeWidth={2.6} strokeCap="round" color="#0b0c0f" />
      <Path path={mkP(`M${x + 1} ${y + 3} Q${x + 8} ${y - 1.5} ${x + 15} ${y + 3}`)} style="stroke" strokeWidth={1.8} strokeCap="round" color={color} />
    </Group>
  );
}

/** A swivel caster from the side: top plate, fork, wheel with its hub. */
function CasterSide({ cx, cy }: { cx: number; cy: number }) {
  return (
    <Group>
      <Rect x={cx - 4} y={cy - 8.5} width={8} height={1.6} color="#a9aeb7" />
      <Path path={mkP(`M${cx - 3} ${cy - 7} L${cx - 2.6} ${cy} M${cx + 3} ${cy - 7} L${cx + 2.6} ${cy}`)} style="stroke" strokeWidth={1.2} color="#8d929c" />
      <Circle cx={cx} cy={cy} r={4.6} color="#0b0c0f" />
      <Circle cx={cx} cy={cy} r={4}>
        <RadialGradient c={vec(cx - 1.2, cy - 1.4)} r={5} colors={['#4a4d55', '#1b1c20', '#08090b']} />
      </Circle>
      <Circle cx={cx} cy={cy} r={1.8} color="#c9ccd2" />
      <Circle cx={cx} cy={cy} r={0.7} color="#2a2c31" />
    </Group>
  );
}

function Drawing() {
  return (
    <Group>
      <Room b={MAP} wall={2} floor="concrete" />
      {/* the truck, its ramp, the corridor with its threshold and its tight corner */}
      <TruckTop b={TRUCK} rear="r" cab={false} />
      <Corridor />
      <RampTop b={RAMP} up="l" />
      <Threshold />
      {/* the stage, the set-down area, the riser and its two cases */}
      <StageDeck b={STAGE} lip={false} r={4} />
      <Block b={SET_DOWN} fill="rgba(91,255,133,0.1)" stroke={SA_INK.ok} r={3} dash />
      <Riser />
      {RISER_CASES.map((c, i) => (
        <RoadCase key={i} b={c} plate={false} />
      ))}
      <Path path={`M${PINCH.x} ${PINCH.y - 6} L${PINCH.x + 4} ${PINCH.y} L${PINCH.x} ${PINCH.y + 6} L${PINCH.x - 4} ${PINCH.y} Z`} color={SA_INK.stop} />
      <Path path={`M${PINCH.x} ${PINCH.y - 6} L${PINCH.x + 4} ${PINCH.y} L${PINCH.x} ${PINCH.y + 6} L${PINCH.x - 4} ${PINCH.y} Z`} style="stroke" strokeWidth={0.6} color="#2a0b07" />
      {/* the route */}
      <Run d={ROUTE} color="#9fd0ff" w={2} dash />
      <ArrowHead x={304} y={173} dx={1} dy={0} color="#9fd0ff" />
      {/* the handling aids: a cart and a hand truck */}
      <Cart />
      <HandTruckTop />
      {/* people, standing clear */}
      {CREW.map((p, i) => (
        <PersonMark key={i} x={p.x} y={p.y} color={SA_INK.crew} />
      ))}
      <PersonMark x={LEAD.x} y={LEAD.y} color={SA_INK.lead} />
      {/* the equipment cards */}
      {ITEMS.map((it, i) => {
        const b = itemBox(i);
        return (
          <Group key={it.cardId}>
            <Card x={b.x} y={b.y} w={b.w} h={b.h} r={5} fill="#121419" edge="#5a6a80" width={1} />
            {it.grip !== 'none' ? <GripMark x={b.x + b.w - 24} y={b.y + 9} color={gripColor(it.grip)} /> : null}
            {it.rolls ? [b.x + b.w - 26, b.x + b.w - 12].map((x) => <CasterSide key={x} cx={x} cy={b.y + b.h - 9} />) : null}
          </Group>
        );
      })}
      <Block b={NOTE_BOX} stroke="#2c2f37" r={5} dash />
    </Group>
  );
}

/** The static scene, made once and handed to every draw (React skips an
 *  element it has already rendered). */
const DRAWING = <Drawing />;
const drawScene = () => DRAWING;

export const LoadInFigure = memo(function LoadInFigure({ keyItems, a11yLabel, cardTitles }: { keyItems: readonly string[]; a11yLabel: string; cardTitles: Readonly<Record<string, string>> }) {
  const masses = ITEMS.map((it) => massOf(cardTitles[it.cardId] ?? ''));
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="sa.05.map"
      keyAnchor="sa.05.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={drawScene}
      overlay={(k) => (
        <>
          <ZoneAnchors zones={ZONES} k={k} />
          <FigWords>
            <FigLabels labels={LABELS} k={k} />
            <FigLabels labels={itemLabels(masses)} k={k} />
          </FigWords>
        </>
      )}
    />
  );
});

