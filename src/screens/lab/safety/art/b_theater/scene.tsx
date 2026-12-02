/**
 * Lesson 14 drawing, HOW IT LOOKS: the Juniper Street Theater floor map, its
 * markers and the alternative route, with the lesson's KEY in the same frame.
 * Static; no person and no injury is drawn.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12), in clean floor
 * plan style: solid wall poché with door openings between the rooms; the
 * stage deck with its lip over the pit rail; two seating blocks of theater
 * seats with a side aisle and a center aisle (lit runners); the mix position
 * with its console; the SM desk; equipment racks; the box office counter;
 * the three exits as green door leaves with push bars and lit EXIT signs; the
 * alternative route as a dashed line with arrowheads toward E2; the first-aid
 * kit, the alarm pull station and the AED cabinet as wall-mounted objects
 * beside their lettered markers; the loading dock with its edge stripe and
 * bumpers; the parking lot with stalls; the assembly area with its sign.
 */
import { Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, MAT, Vents } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import { AisleRunner, Console, DockEdge, DoorGap, ExitDoor, Room, SMAT, SeatRow, StageDeck, WordPlate } from '../sharedA/objects';
import { BFigure, Badge, Panel, Stroke } from '../b_common/BFigure';
import {
  ALT_ROUTE, ASSEMBLY, BOX, BUILDING, DOCK, EXITS, EXIT_GREEN, KEY_SWATCHES, LABELS, LOT, MARKERS, MARK_AED, MARK_EXITS, MIX, ROOMS, ROUTE_GREEN, ROWS,
} from './geometry';

const CONCRETE = SMAT.concrete[1];
const CARPET = '#16181e';
type R = { x: number; y: number; w: number; h: number };

/** A room's floor (drawn over the wall poché, so the gaps between rooms read
 *  as walls). */
function Floor({ b, ramp }: { b: R; ramp: readonly string[] }) {
  return (
    <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
      <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.4, b.y + b.h)} colors={[...ramp]} />
    </Rect>
  );
}

/** A small arrowhead on the alternative route, pointing along (dx, dy). */
function RouteArrow({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  const s = 4.2;
  const nx = -dy;
  const ny = dx;
  return <Path path={`M${x + dx * s} ${y + dy * s} L${x - dx * s + nx * s * 0.8} ${y - dy * s + ny * s * 0.8} L${x - dx * s - nx * s * 0.8} ${y - dy * s - ny * s * 0.8} Z`} color={ROUTE_GREEN} />;
}

/** A wall-mounted cabinet seen from above: its body and colored face band. */
function WallBox({ x, y, w, h, face, mark }: { x: number; y: number; w: number; h: number; face: string; mark?: 'cross' | 'heart' | 'pull' }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <Group>
      <Body x={x} y={y} w={w} h={h} r={1} ramp={mark === 'pull' ? ['#ff8a7a', '#d8362a', '#a8231a', '#7a160f'] : MAT.lightPlastic} />
      {mark === 'cross' ? <Path path={`M${cx - 0.9} ${cy - 2.6} h1.8 v1.7 h1.7 v1.8 h-1.7 v1.7 h-1.8 v-1.7 h-1.7 v-1.8 h1.7 Z`} color={face} /> : null}
      {mark === 'heart' ? <Path path={`M${cx} ${cy + 2.4} C${cx - 4} ${cy - 0.5} ${cx - 2.2} ${cy - 3.4} ${cx} ${cy - 1.4} C${cx + 2.2} ${cy - 3.4} ${cx + 4} ${cy - 0.5} ${cx} ${cy + 2.4} Z`} color={face} /> : null}
      {mark === 'pull' ? <RoundedRect x={cx - 1.6} y={cy - 0.8} width={3.2} height={1.6} r={0.5} color="#f2f2ee" /> : null}
      {mark !== 'pull' ? <Rect x={x + 0.6} y={y + 0.6} width={w - 1.2} height={1.2} color={face} /> : null}
    </Group>
  );
}

/** The equipment racks: two rack tops with vents along the room's wall. */
function Racks() {
  const e = ROOMS.equipment;
  return (
    <Group>
      {[0, 1].map((i) => (
        <Group key={i}>
          <Body x={e.x + e.w - 16} y={e.y + 34 + i * 14} w={13} h={12} r={1} ramp={SMAT.caseBlack} />
          <Vents x={e.x + e.w - 14} y={e.y + 36 + i * 14} w={9} h={8} n={4} vertical={false} />
        </Group>
      ))}
    </Group>
  );
}

function Drawing() {
  const st = ROOMS.stage;
  const pit = ROOMS.pit;
  const seat = ROOMS.seating;
  const lobby = ROOMS.lobby;
  const bo = ROOMS.boxOffice;
  return (
    <Group>
      {/* outside: the loading dock and the parking lot with the assembly area */}
      <Panel {...DOCK} r={4} fill="#1a1c21" stroke="#4a4e58" />
      <Rect x={DOCK.x + 3} y={DOCK.y + 14} width={DOCK.w - 6} height={DOCK.h - 24}>
        <LinearGradient start={vec(DOCK.x, DOCK.y)} end={vec(DOCK.x + DOCK.w, DOCK.y + DOCK.h)} colors={['#2a2c31', '#1f2125']} />
      </Rect>
      <DockEdge x0={DOCK.x + 3} x1={DOCK.x + DOCK.w - 3} y={DOCK.y + DOCK.h - 8} bumpers={[DOCK.x + 16, DOCK.x + DOCK.w - 16]} />
      <Panel {...LOT} r={6} fill="#14161a" stroke="#3a3e48" />
      {Array.from({ length: 8 }, (_, i) => (
        <Line key={i} p1={vec(24 + i * 30, LOT.y + 6)} p2={vec(24 + i * 30, LOT.y + 22)} color="rgba(240,240,236,0.45)" strokeWidth={0.9} />
      ))}
      {[0, 2, 3, 6].map((i) => (
        <Group key={`car${i}`}>
          <Body x={28 + i * 30} y={LOT.y + 5} w={22} h={16} r={3} ramp={i === 2 ? ['#c9ccd3', '#a3a7b0', '#8a8f99', '#6c7079'] : ['#5a6070', '#454a56', '#353943', '#2a2d35']} />
          <RoundedRect x={31 + i * 30} y={LOT.y + 7} width={4.5} height={12} r={1.2} color="#0e1a26" />
          <RoundedRect x={43 + i * 30} y={LOT.y + 7.5} width={3.5} height={11} r={1.2} color="#0e1a26" />
        </Group>
      ))}
      <Panel {...ASSEMBLY} r={6} fill="#0f2416" stroke={EXIT_GREEN} sw={1.4} dash />
      <Path path={`M${ASSEMBLY.x + 4} ${ASSEMBLY.y + ASSEMBLY.h - 4} L${ASSEMBLY.x + 14} ${ASSEMBLY.y + ASSEMBLY.h - 14}`} style="stroke" strokeWidth={0.6} color="rgba(91,255,133,0.25)" />
      {/* the assembly-point sign on its post: four arrows toward the center */}
      <Body x={ASSEMBLY.x + ASSEMBLY.w - 15} y={ASSEMBLY.y + 4} w={11} h={11} r={1} ramp={['#7dffa4', EXIT_GREEN, '#2fae59', '#1d7a3a']} />
      <Path path={`M${ASSEMBLY.x + ASSEMBLY.w - 13} ${ASSEMBLY.y + 6} l2.4 2.4 M${ASSEMBLY.x + ASSEMBLY.w - 6} ${ASSEMBLY.y + 6} l-2.4 2.4 M${ASSEMBLY.x + ASSEMBLY.w - 13} ${ASSEMBLY.y + 13} l2.4 -2.4 M${ASSEMBLY.x + ASSEMBLY.w - 6} ${ASSEMBLY.y + 13} l-2.4 -2.4`} style="stroke" strokeWidth={1} strokeCap="round" color="#f2f2ee" />

      {/* the building: wall poché, then each room's floor (the gaps read as walls) */}
      <Room b={BUILDING} wall={4} floor="concrete" />
      <Rect x={BUILDING.x + 4} y={BUILDING.y + 4} width={BUILDING.w - 8} height={BUILDING.h - 8}>
        <LinearGradient start={vec(BUILDING.x, BUILDING.y)} end={vec(BUILDING.x + BUILDING.w * 0.4, BUILDING.y + BUILDING.h)} colors={['#3d4048', '#30333a', '#26282e']} />
      </Rect>
      <Floor b={ROOMS.wing} ramp={SMAT.concrete} />
      <Floor b={ROOMS.corridor} ramp={SMAT.concrete} />
      <Floor b={ROOMS.equipment} ramp={SMAT.concrete} />
      <Floor b={seat} ramp={SMAT.carpet} />
      <Floor b={lobby} ramp={SMAT.carpet} />
      <Floor b={bo} ramp={['#22252b', '#1c1e23']} />
      {/* door openings between the rooms */}
      <DoorGap x={ROOMS.wing.x + ROOMS.wing.w} y={28} len={20} wall={st.x - ROOMS.wing.x - ROOMS.wing.w} floor={CONCRETE} />
      <DoorGap x={st.x + st.w} y={26} len={18} wall={ROOMS.corridor.x - st.x - st.w} floor={CONCRETE} />
      <DoorGap x={seat.x + seat.w} y={100} len={16} wall={ROOMS.corridor.x - seat.x - seat.w} floor={CONCRETE} />
      <DoorGap x={246} y={ROOMS.corridor.y + ROOMS.corridor.h} len={24} wall={ROOMS.equipment.y - ROOMS.corridor.y - ROOMS.corridor.h} vertical={false} floor={CONCRETE} />
      <DoorGap x={30} y={seat.y + seat.h} len={12} wall={lobby.y - seat.y - seat.h} vertical={false} floor={CARPET} />
      <DoorGap x={124} y={seat.y + seat.h} len={12} wall={lobby.y - seat.y - seat.h} vertical={false} floor={CARPET} />
      <DoorGap x={BUILDING.x} y={130} len={20} wall={seat.x - BUILDING.x} floor={CARPET} />

      {/* the stage, its lip over the pit and the pit rail */}
      <StageDeck b={st} seam={32} />
      <Rect x={pit.x} y={pit.y} width={pit.w} height={pit.h}>
        <LinearGradient start={vec(0, pit.y)} end={vec(0, pit.y + pit.h)} colors={['#000000', '#08090b', '#121318']} />
      </Rect>
      <Line p1={vec(pit.x, pit.y + pit.h - 0.6)} p2={vec(pit.x + pit.w, pit.y + pit.h - 0.6)} color="#8d929c" strokeWidth={1} />
      <Line p1={vec(pit.x, pit.y + pit.h - 1.1)} p2={vec(pit.x + pit.w, pit.y + pit.h - 1.1)} color="rgba(255,255,255,0.35)" strokeWidth={0.3} />

      {/* the SM desk in the wing, the first-aid kit on the desk */}
      <Body x={ROOMS.wing.x + 4} y={30} w={44} h={9} r={1} ramp={['#5a4a32', '#4a3c28', '#3a2e1e', '#2c2216']} />
      <Rect x={ROOMS.wing.x + 9} y={31.5} width={12} height={4} color="#0d2236" />
      <WallBox x={ROOMS.wing.x + 38} y={29} w={9} h={11} face="#2fae59" mark="cross" />

      {/* seating: a side aisle, two seat blocks either side of a center aisle, a rear cross aisle */}
      <AisleRunner b={{ x: 30, y: seat.y + 4, w: 12, h: seat.h - 4 }} />
      <AisleRunner b={{ x: 124, y: seat.y + 4, w: 12, h: 74 }} lights={false} />
      {ROWS.map((y) => (
        <Group key={y}>
          <SeatRow b={{ x: 44, y: y - 4, w: 78, h: 8 }} pitch={7.8} />
          <SeatRow b={{ x: 138, y: y - 4, w: 82, h: 8 }} pitch={8.2} />
        </Group>
      ))}
      <WordPlate x={104} y={119.5} w={52} h={12} />
      {/* the alarm pull station on the wall by E2 */}
      <WallBox x={seat.x} y={117} w={5} h={7} face="#ffd0c8" mark="pull" />

      {/* the mix position: its riser and the console */}
      <Panel {...MIX} r={3} fill="#1a160c" stroke={INK.title} sw={1.2} />
      <Console b={{ x: MIX.x + 3, y: MIX.y + 2, w: MIX.w - 6, h: MIX.h - 4 }} plateY={0.4} />

      {/* the equipment room racks; the box office counter; the lobby doors */}
      <Racks />
      <Body x={bo.x + 1} y={bo.y + 2} w={5} h={bo.h - 4} r={0.8} ramp={['#8a6a44', '#6e5232', '#5a4228', '#45321e']} />
      {/* the AED cabinet on the lobby wall */}
      <WallBox x={201} y={lobby.y + 0.5} w={9} h={7} face="#d8362a" mark="heart" />

      {/* exits: a green door leaf with a push bar and a lit EXIT sign, and the E chip */}
      <ExitDoor x={EXITS[0].cx - 12} y={BUILDING.y + BUILDING.h - 4} len={24} thick={4} vertical={false} inside={-1} />
      <ExitDoor x={BUILDING.x} y={EXITS[1].cy - 10} len={20} thick={4} vertical inside={1} />
      <ExitDoor x={BUILDING.x + BUILDING.w - 4} y={EXITS[2].cy - 10} len={20} thick={4} vertical inside={-1} />
      {EXITS.map((e) => (
        <Group key={e.id}>
          <RoundedRect x={e.chip.x + 0.4} y={e.chip.y + 0.9} width={24} height={13} r={3} color="rgba(0,0,0,0.5)" />
          <RoundedRect x={e.chip.x} y={e.chip.y} width={24} height={13} r={3}>
            <LinearGradient start={vec(0, e.chip.y)} end={vec(0, e.chip.y + 13)} colors={['#8dffb0', EXIT_GREEN, '#3fd06a']} />
          </RoundedRect>
        </Group>
      ))}

      {/* the alternative route from the mix position to E2, with its arrowheads */}
      <Stroke d={ALT_ROUTE} color="rgba(0,0,0,0.6)" w={3} />
      <Stroke d={ALT_ROUTE} color={ROUTE_GREEN} w={1.8} dash={[5, 3.5]} />
      <RouteArrow x={66} y={183} dx={-1} dy={0} />
      <RouteArrow x={36} y={160} dx={0} dy={-1} />
      <RouteArrow x={22} y={140} dx={-1} dy={0} />

      {/* lettered markers */}
      {MARKERS.map((m) => (
        <Badge key={m.id} cx={m.cx} cy={m.cy} r={m.r} stroke={m.color} />
      ))}
    </Group>
  );
}

export function TheaterMapFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <BFigure
      num={14}
      box={BOX}
      figureAnchor="sa.14.map"
      keyAnchor="sa.14.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      labels={LABELS}
      marks={[
        { id: 'sa.14.exits', ...MARK_EXITS },
        { id: 'sa.14.aed', ...MARK_AED },
      ]}
    />
  );
}
