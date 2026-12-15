/**
 * Lesson 9 drawing, HOW IT LOOKS: the six scene cards. Equipment and floor
 * markings only (the technician in scene 6 is a floor marker, never a body);
 * no rigging assembly detail; a hazard cue appears once its card is answered
 * right. Static.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): each card is a
 * small elevation with a back wall and a floor in low perspective; a scissor
 * platform with guardrails, toe board, scissor links and tires; a stepladder
 * with aluminum rails, treads, spreader and rubber feet; a road case with its
 * extrusions, ball corners, latches and casters under a folding chair; a
 * fixture on a round pipe with its clamp and yoke; a flown array of four
 * boxes with grilles; a truss with lacing over a taped keep-out zone and
 * traffic cones. Light from the upper left, contact shadows, fine detail.
 */
import { Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Screw } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import type { Answers } from '../../../grounding/pages/DecisionCards';
import { BFigure, Badge, Panel, StopMark, Stroke } from '../b_common/BFigure';
import { ConeSide, FloorPlane, FloorShadow, KeepOut, PaperTag, TrussSide, Tube, WallPlane } from '../b_common/kit';
import {
  BOX, CUE_ORANGE, FLOOR_Y, GO_GREEN, KEY_SWATCHES, LABELS, MARK_EXCLUSION, MARK_PAPERWORK, PANEL, SCENES, TAG, TAG_W, ZONE, cueLabels, cueWords, type SceneId,
} from './geometry';

/** Where things stand on the floor (the floor plane runs 82 to 97). */
const GROUND = FLOOR_Y - 2;
const ALU = '#c9ccd3';
const STEEL = '#8d929c';
const DARK = ['#4a4d55', '#2c2e34', '#1b1c20', '#111215'] as const;

function Zone({ z }: { z: { dx: number; dy: number; w: number; h: number } }) {
  return <KeepOut x={z.dx} y={z.dy} w={z.w} h={z.h} color={CUE_ORANGE} />;
}

function Cone({ x }: { x: number }) {
  return <ConeSide x={x} y={GROUND + 1} w={10} h={13} />;
}

/** A tire and hub, seen from the side. */
function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <Group>
      <FloorShadow cx={cx} y={cy + r} w={r * 2.6} h={2} />
      <Circle cx={cx} cy={cy} r={r}>
        <RadialGradient c={vec(cx - r * 0.3, cy - r * 0.35)} r={r * 1.4} colors={['#4a4d55', '#1b1c20', '#0b0c0f']} />
      </Circle>
      <Circle cx={cx} cy={cy} r={r * 0.5}>
        <RadialGradient c={vec(cx - r * 0.15, cy - r * 0.2)} r={r * 0.7} colors={['#eef1f6', '#9aa0ab', '#4a4e57']} />
      </Circle>
      <Circle cx={cx} cy={cy} r={r * 0.15} color="#2a2c31" />
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={0.5} color="#050506" />
    </Group>
  );
}

/** One loudspeaker box of the array, side-on: the cabinet, its grille with
 *  fine perforation rows, the rigging plate at each end. */
function ArrayBox({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  let perf = '';
  for (let yy = y + 2.4; yy < y + h - 1.6; yy += 1.2) perf += `M${(x + 4).toFixed(2)} ${yy.toFixed(2)} L${(x + w - 4).toFixed(2)} ${yy.toFixed(2)} `;
  return (
    <Group>
      <Body x={x} y={y} w={w} h={h} r={1.2} ramp={['#3a3d44', '#24262c', '#18191d', '#101114']} />
      <Rect x={x + 3.5} y={y + 1.6} width={w - 7} height={h - 3.2} color="#0b0c0f" />
      <Path path={perf} style="stroke" strokeWidth={0.35} color="rgba(150,156,168,0.45)" />
      {[x + 0.4, x + w - 3.2].map((px) => (
        <Group key={px}>
          <Rect x={px} y={y - 0.6} width={2.8} height={h + 1.2}>
            <LinearGradient start={vec(px, 0)} end={vec(px + 2.8, 0)} colors={['#c9ccd3', '#8a8f99', '#5d626b']} />
          </Rect>
          <Circle cx={px + 1.4} cy={y + 2} r={0.55} color="#2a2c31" />
          <Circle cx={px + 1.4} cy={y + h - 2} r={0.55} color="#2a2c31" />
        </Group>
      ))}
    </Group>
  );
}

/** Each scene in panel units (0..114 × 0..130). */
function SceneArt({ id }: { id: SceneId }) {
  switch (id) {
    case 'platform': {
      // scissor links: two stages of crossed steel bars between deck and chassis
      const links = ['M31 54 L83 65', 'M83 54 L31 65', 'M31 65 L83 76', 'M83 65 L31 76'];
      return (
        <Group>
          <TrussSide x0={8} x1={106} y0={21} y1={29} bay={7} />
          <Zone z={ZONE.platform} />
          <FloorShadow cx={57} y={GROUND} w={70} h={4} />
          {/* the chassis with its control box and the tires */}
          <Body x={25} y={75} w={64} h={10} r={1.5} />
          <Rect x={27} y={77} width={60} height={1.2} color="#ffb347" opacity={0.85} />
          <Body x={74} y={78.5} w={9} h={5} r={0.8} ramp={DARK} shadow={false} />
          <Wheel cx={35} cy={86.5} r={4} />
          <Wheel cx={79} cy={86.5} r={4} />
          {/* the scissor stack */}
          {links.map((d) => (
            <Tube key={d} d={d} w={2.2} base="#ffb347" rim="#3a2408" sheen="rgba(255,236,200,0.75)" />
          ))}
          {[
            [57, 59.5],
            [57, 70.5],
            [31, 65],
            [83, 65],
          ].map(([x, y]) => (
            <Screw key={`${x}-${y}`} x={x} y={y} r={1.3} slot />
          ))}
          {/* the deck and the guardrail: posts, top and mid rails, toe board */}
          <Body x={24} y={49.5} w={66} h={5} r={1} ramp={['#d9dce2', '#a3a7b0', '#7c808a', '#5d626b']} />
          <Rect x={26} y={45} width={62} height={4.5}>
            <LinearGradient start={vec(0, 45)} end={vec(0, 49.5)} colors={['#ffd36b', '#e8a53a']} />
          </Rect>
          <Rect x={26} y={45} width={62} height={4.5} style="stroke" strokeWidth={0.5} color="#5a3406" />
          <Tube d="M27 49 L27 33 M57 49 L57 33 M87 49 L87 33" w={1.6} base={ALU} />
          <Tube d="M27 33.5 L87 33.5" w={1.8} base={ALU} cap="butt" />
          <Tube d="M27 40.5 L87 40.5" w={1.4} base={ALU} cap="butt" />
          <Cone x={10} />
          <Cone x={94} />
        </Group>
      );
    }
    case 'ladder': {
      // front rails (with the treads) lean left, rear rails lean right
      const fx = (y: number) => 52 - (18 * (y - 32)) / 58;
      const rx = (y: number) => 62 + (18 * (y - 32)) / 58;
      return (
        <Group>
          <FloorShadow cx={57} y={GROUND} w={56} h={3.4} />
          {/* rear rails (behind), then the spreader brace, then the front rails and treads */}
          <Tube d={`M62 31 L${rx(GROUND).toFixed(2)} ${GROUND - 1.5}`} w={2.6} base="#a3a7b0" />
          <Tube d={`M${fx(63).toFixed(2)} 63 L57 64.5 L${rx(63).toFixed(2)} 63`} w={1} base={STEEL} />
          <Screw x={57} y={64.5} r={0.9} slot />
          {[42, 54, 66, 78].map((y) => (
            <Group key={y}>
              <Rect x={fx(y) - 0.5} y={y - 1.2} width={9} height={2.4}>
                <LinearGradient start={vec(0, y - 1.2)} end={vec(0, y + 1.2)} colors={['#eef1f6', '#a3a7b0', '#6c7079']} />
              </Rect>
              <Rect x={fx(y) - 0.5} y={y - 1.2} width={9} height={2.4} style="stroke" strokeWidth={0.4} color="#1b1c20" />
              <Line p1={vec(fx(y) + 0.5, y - 0.2)} p2={vec(fx(y) + 8, y - 0.2)} color="rgba(0,0,0,0.35)" strokeWidth={0.3} />
            </Group>
          ))}
          <Tube d={`M52 31 L${fx(GROUND).toFixed(2)} ${GROUND - 1.5}`} w={2.8} base={ALU} />
          {/* the molded top cap */}
          <Body x={47} y={26} w={20} h={5.5} r={1.5} ramp={['#ffb347', '#e27a22', '#b85a12', '#7a3a08']} />
          <Rect x={50} y={27.2} width={14} height={1.4} color="rgba(0,0,0,0.35)" />
          {/* the crack on the front rail */}
          <Stroke d="M46.5 53 L43.5 56.5 L47 59.5 L43.8 63.5" color="#1b0805" w={2.2} />
          <Stroke d="M46.5 53 L43.5 56.5 L47 59.5 L43.8 63.5" color={CUE_ORANGE} w={1.2} />
          {/* rear foot present (rubber), front foot missing (its outline dashed) */}
          <Body x={rx(GROUND) - 4.5} y={GROUND - 2} w={9} h={3.2} r={1} ramp={DARK} />
          <Stroke d={`M${(fx(GROUND) - 4.5).toFixed(2)} ${GROUND - 2} h9 v3.2 h-9 Z`} color={CUE_ORANGE} w={1} dash={[2, 2]} />
        </Group>
      );
    }
    case 'chair':
      return (
        <Group>
          <FloorShadow cx={57} y={GROUND} w={68} h={4} />
          {/* the road case, side-on, on its casters */}
          <Wheel cx={34} cy={87.5} r={2.6} />
          <Wheel cx={80} cy={87.5} r={2.6} />
          <Rect x={30} y={83.5} width={8} height={1.6} color="#6b707a" />
          <Rect x={76} y={83.5} width={8} height={1.6} color="#6b707a" />
          <Body x={26} y={58} w={62} h={26} r={1.6} ramp={['#3c3f46', '#2a2c32', '#1d1e22', '#141518']} />
          {/* the lid seam extrusion, the end extrusions, the ball corners */}
          <Rect x={26.5} y={64.5} width={61} height={1.6}>
            <LinearGradient start={vec(0, 64.5)} end={vec(0, 66.1)} colors={['#eef1f6', '#8a8f99']} />
          </Rect>
          {[26.5, 85.7].map((x) => (
            <Rect key={x} x={x} y={58.5} width={1.8} height={25}>
              <LinearGradient start={vec(x, 0)} end={vec(x + 1.8, 0)} colors={['#e3e6ec', '#8d929c']} />
            </Rect>
          ))}
          {[
            [28, 59.6],
            [86, 59.6],
            [28, 82.4],
            [86, 82.4],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={2}>
              <RadialGradient c={vec(x - 0.8, y - 0.9)} r={3} colors={['#ffffff', '#b9bec7', '#5d626b']} />
            </Circle>
          ))}
          {/* butterfly latches on the seam and the recessed grip */}
          {[40, 74].map((x) => (
            <RoundedRect key={x} x={x - 2.2} y={63.2} width={4.4} height={4.2} r={0.8} color="#d7dbe2" />
          ))}
          <RoundedRect x={49} y={71} width={16} height={6} r={1.5} color="#07080a" />
          <RoundedRect x={50.5} y={72.2} width={13} height={1.6} r={0.8} color="#9aa0aa" />
          {/* a folding chair standing on the lid: back post, backrest, seat, front leg, stretcher */}
          <Tube d="M48 58 L50.5 21" w={2.2} base="#a3a7b0" />
          <Tube d="M74 58 L69 43.5" w={2.2} base="#a3a7b0" />
          <Tube d="M49.4 50 L72 53" w={1.1} base="#8d929c" />
          <Body x={47.5} y={21} w={9} h={12} r={2.2} ramp={['#6a7080', '#4d5260', '#393d48', '#2a2d35']} shadow={false} />
          <Body x={48} y={40.5} w={25} h={3.4} r={1.2} ramp={['#6a7080', '#4d5260', '#393d48', '#2a2d35']} />
          <Oval x={46.5} y={57} width={3.5} height={1.6} color="#1b1c20" />
          <Oval x={72.5} y={57} width={3.5} height={1.6} color="#1b1c20" />
        </Group>
      );
    case 'fixture':
      return (
        <Group>
          <Tube d="M8 28 L106 28" w={3} base="#a3a7b0" cap="butt" />
          {/* the hook clamp over the pipe, its wing bolt, and the yoke */}
          <Path path="M52 25 Q52 22.5 57 22.5 Q62 22.5 62 26 L62 33 L52 33 Z">
            <LinearGradient start={vec(52, 22)} end={vec(62, 33)} colors={['#6b707a', '#3b3f47', '#262930']} />
          </Path>
          <Path path="M52 25 Q52 22.5 57 22.5 Q62 22.5 62 26 L62 33 L52 33 Z" style="stroke" strokeWidth={0.5} color="#0b0c0f" />
          <Screw x={64.5} y={30} r={1.4} slot />
          <Tube d="M57 33 L57 38" w={2} base={STEEL} />
          <Tube d="M42 57 L42 38 L72 38 L72 57" w={1.8} base="#3b3f47" rim="#0b0c0f" sheen="rgba(200,206,216,0.5)" />
          {/* the fixture: the can with its cooling fins, the yoke knobs, the lens and gel frame */}
          <Body x={44} y={41} w={26} h={30} r={4} ramp={DARK} />
          {[46.5, 50, 53.5].map((y) => (
            <Line key={y} p1={vec(46, y)} p2={vec(68, y)} color="rgba(0,0,0,0.65)" strokeWidth={0.6} />
          ))}
          {[42, 72].map((x) => (
            <Circle key={x} cx={x} cy={56} r={2.4}>
              <RadialGradient c={vec(x - 0.8, 55)} r={3.2} colors={['#6b6f78', '#2b2d33', '#08090b']} />
            </Circle>
          ))}
          <Rect x={45.5} y={70.5} width={23} height={2.2} color="#6b707a" />
          <RoundedRect x={47} y={72.5} width={20} height={3.6} r={1}>
            <LinearGradient start={vec(47, 72.5)} end={vec(67, 76)} colors={['#fff1c2', '#d9c27a', '#8a6e2a']} />
          </RoundedRect>
          {/* where a secondary support would run: shown missing */}
          <Stroke d="M72 30 Q84 44 72 58" color={CUE_ORANGE} w={1} dash={[2, 2.5]} />
        </Group>
      );
    case 'array':
      return (
        <Group>
          {/* the steel beam the array hangs from (no rigging assembly detail) */}
          <Rect x={8} y={19} width={98} height={1.4} color="#6b707a" />
          <Rect x={8} y={20.4} width={98} height={2.2} color="#3b3f47" />
          <Rect x={8} y={22.6} width={98} height={1.4} color="#6b707a" />
          <Tube d="M40 24 L40 28.5 M74 24 L74 28.5" w={1} base={STEEL} />
          {/* the fly frame and the four boxes */}
          <Body x={31} y={28} w={52} h={4} r={0.8} ramp={['#8a8f99', '#6b707a', '#545861', '#41444c']} />
          {[0, 1, 2, 3].map((i) => (
            <Group key={i} transform={[{ translateX: 34 + i * 1.6 }, { translateY: 32.6 + i * 11 }, { rotate: (i * 2.2 * Math.PI) / 180 }]}>
              <ArrayBox x={0} y={0} w={46} h={10} />
            </Group>
          ))}
          <Zone z={ZONE.array} />
          <Cone x={14} />
          <Cone x={90} />
        </Group>
      );
    case 'below':
      return (
        <Group>
          {/* the truss overhead, a fixture being hung above the taped zone */}
          <TrussSide x0={8} x1={106} y0={24} y1={36} bay={8} />
          <Tube d="M30 36 L30 41" w={1.6} base={STEEL} />
          <Body x={23} y={41} w={14} h={15} r={2.5} ramp={DARK} />
          <RoundedRect x={24.5} y={55.5} width={11} height={2.4} r={0.8} color="#d9c27a" />
          <Zone z={ZONE.below} />
          <Cone x={2} />
          {/* the technician: a floor marker outside the keep-out area, under the truss */}
          <Oval x={77} y={83} width={16} height={7} color="rgba(0,0,0,0.45)" />
          <Oval x={76} y={81.5} width={16} height={7} color="rgba(255,154,60,0.2)" />
          <Oval x={76.7} y={82.2} width={14.6} height={5.6} style="stroke" strokeWidth={1.4} color={CUE_ORANGE} />
          <Circle cx={84} cy={85} r={1.3} color={CUE_ORANGE} />
          <Stroke d="M84 40 L84 79" color={CUE_ORANGE} w={1} dash={[2, 3]} />
        </Group>
      );
    default:
      return null;
  }
}

function Drawing() {
  return (
    <Group>
      {SCENES.map((s) => (
        <Group key={s.id}>
          <Panel x={s.x} y={s.y} w={PANEL.w} h={PANEL.h} r={8} fill={INK.panel} stroke={s.critical ? 'rgba(255,107,94,0.55)' : INK.panelEdge} sw={1.2} />
          <Group transform={[{ translateX: s.x }, { translateY: s.y }]}>
            <Group clip={{ x: 3, y: 19, width: PANEL.w - 6, height: 78 }}>
              <WallPlane x={3} y={19} w={PANEL.w - 6} h={64} />
              <FloorPlane x0={3} x1={PANEL.w - 3} y0={82} y1={97} />
            </Group>
            <SceneArt id={s.id} />
            {s.tag ? (
              s.tag === 'present' ? (
                <PaperTag x={TAG.dx} y={TAG.dy} w={TAG_W.present} h={TAG.h} fill={GO_GREEN} edge="#1d6b36" />
              ) : (
                <Panel x={TAG.dx} y={TAG.dy} w={TAG_W.missing} h={TAG.h} r={3} fill="#2a1408" stroke={CUE_ORANGE} sw={1} dash />
              )
            ) : null}
          </Group>
          <Badge cx={s.x + 12} cy={s.y + 11} r={8} />
          {s.critical ? <StopMark cx={s.x + PANEL.w - 12} cy={s.y + 11} r={7.5} /> : null}
        </Group>
      ))}
    </Group>
  );
}

export function ScenesFigure({
  keyItems,
  a11yLabel,
  answers,
  isRight,
  openId,
  onOpen,
}: {
  keyItems: readonly string[];
  a11yLabel: string;
  answers: Answers;
  /** Says whether a card is answered right. With it, a scene's cue shows only
   *  then (a wrong pick no longer gives the hazard away). Without it the cue
   *  shows after any choice, as before. */
  isRight?: (cardId: string) => boolean;
  openId?: string;
  onOpen: (cardId: string) => void;
}) {
  const chosen = (cardId: string) => (answers[cardId]?.length ?? 0) > 0;
  const shown = isRight ?? chosen;
  return (
    <BFigure
      num={9}
      box={BOX}
      figureAnchor="sa.09.scenes"
      keyAnchor="sa.09.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${cueWords(shown)}`}
      draw={() => <Drawing />}
      labels={[...LABELS, ...cueLabels(shown)]}
      spots={SCENES.map((s) => ({ cardId: s.cardId, name: s.name, x: s.x, y: s.y, w: PANEL.w, h: PANEL.h }))}
      marks={[
        { id: 'sa.09.paperwork', ...MARK_PAPERWORK },
        { id: 'sa.09.exclusion', ...MARK_EXCLUSION },
      ]}
      openId={openId}
      onOpen={onOpen}
    />
  );
}
