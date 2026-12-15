/**
 * Lesson 10 drawing, HOW IT LOOKS: the eleven item tiles and the response-tag
 * legend. Equipment only, static: no person, no flame, no injury, nothing
 * blinking.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12, and the Grounding
 * finish kit): a double-insulated wall supply with its two flat blades and
 * the square-in-a-square mark; the amp plug's face with two blades and the
 * broken-off ground pin; a cord with a split jacket and its inner conductors;
 * a vocal mic with a mesh grille; a distro box with outlets and breakers
 * standing in a puddle; a breaker panel with its door CLOSED and latched; a
 * power amp with rack ears, vents, meters and knobs; an amp rack with a soft
 * still plume of smoke (no flame); a swollen battery pack; a disconnect
 * switch with a padlocked hasp and a signed tag; a metal rack touched by a
 * cord's bare conductors. Light from the upper left, contact shadows.
 */
import { BlurMask, Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Conductor, Jacket, Knob, Led, MAT, Recess, RoundRecess, Screw, Vents } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import type { Answers } from '../../../grounding/pages/DecisionCards';
import { BFigure, Badge, Panel, StopMark, Stroke } from '../b_common/BFigure';
import { FloorShadow, PaperTag, Tube } from '../b_common/kit';
import { BOX, ITEMS, KEY_SWATCHES, LABELS, LEGEND, MARK_EARTH_PIN, MARK_LOCK_TAG, RESPONSE, TAG_DY, TILE, tagLabels, tagWords, tileAt, type ItemIcon } from './geometry';

const ORANGE = '#ff9a3c';
const LOCK = '#ffc64d';

/** A flat plug blade seen end-on in a plug face: a nickel slot with its lit edge. */
function Blade({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <Group>
      <RoundedRect x={x + 0.4} y={y + 0.7} width={w} height={h} r={0.6} color="rgba(0,0,0,0.6)" />
      <RoundedRect x={x} y={y} width={w} height={h} r={0.6}>
        <LinearGradient start={vec(x, y)} end={vec(x + w, y + h)} colors={['#f4f5f7', '#c9ccd2', '#8a8f99']} />
      </RoundedRect>
      <RoundedRect x={x} y={y} width={w} height={h} r={0.6} style="stroke" strokeWidth={0.4} color="#3a3d44" />
    </Group>
  );
}

/** A duplex outlet face (two sockets with their slots and earth holes). */
function Outlet({ x, y }: { x: number; y: number }) {
  return (
    <Group>
      <Body x={x} y={y} w={8} h={12} r={1.4} ramp={MAT.ivory} shadow={false} />
      {[y + 1.6, y + 6.6].map((sy) => (
        <Group key={sy}>
          <Rect x={x + 2} y={sy} width={0.9} height={2.2} color="#1b1c20" />
          <Rect x={x + 5.1} y={sy} width={0.9} height={2.6} color="#1b1c20" />
          <Circle cx={x + 4} cy={sy + 3.4} r={0.6} color="#1b1c20" />
        </Group>
      ))}
    </Group>
  );
}

/** Each icon in tile units (0..86 × 0..84), drawn in the band y 24–64. */
function Icon({ icon }: { icon: ItemIcon }) {
  switch (icon) {
    case 'supply':
      return (
        <Group transform={[{ translateY: 3 }]}>
          {/* the cord out of the bottom, its strain relief, the DC plug */}
          <Jacket d="M23 57 C23 62 30 62 34 60" w={1.8} />
          <RoundedRect x={20.5} y={54} width={5} height={4} r={1} color="#1b1c20" />
          {/* the two flat blades on top */}
          <Rect x={14.5} y={25} width={2.6} height={8} color="#a3a7b0" />
          <Rect x={29} y={25} width={2.6} height={8} color="#a3a7b0" />
          <Line p1={vec(15, 25.5)} p2={vec(15, 32.5)} color="rgba(255,255,255,0.7)" strokeWidth={0.5} />
          <Line p1={vec(29.5, 25.5)} p2={vec(29.5, 32.5)} color="rgba(255,255,255,0.7)" strokeWidth={0.5} />
          {/* the molded body with its rating plate and the double-insulated mark */}
          <Body x={8} y={32} w={30} h={23} r={4} ramp={MAT.plastic} />
          <RoundedRect x={11.5} y={35} width={23} height={17} r={1.5} color="rgba(255,255,255,0.05)" />
          <Stroke d="M17 37.5 h12 v12 h-12 Z" color={INK.text} w={1.1} />
          <Stroke d="M20 40.5 h6 v6 h-6 Z" color={INK.text} w={1.1} />
        </Group>
      );
    case 'plug':
      return (
        <Group>
          {/* the plug face: a rounded molded body, two blades, the ground pin broken off */}
          <Circle cx={25} cy={47} r={16.5} color="rgba(0,0,0,0.5)">
            <BlurMask blur={2} style="normal" />
          </Circle>
          <Circle cx={24} cy={46} r={16}>
            <RadialGradient c={vec(18, 39)} r={22} colors={['#4a4d55', '#2c2e34', '#15161a']} />
          </Circle>
          <Circle cx={24} cy={46} r={12.5} style="stroke" strokeWidth={0.5} color="rgba(255,255,255,0.08)" />
          <Circle cx={24} cy={46} r={16} style="stroke" strokeWidth={0.9} color="#0b0c0f" />
          <Blade x={15.2} y={36} w={3.2} h={9.5} />
          <Blade x={29.6} y={36} w={3.2} h={10.5} />
          {/* where the ground pin should be: a broken stub, ringed */}
          <RoundRecess cx={24} cy={54} r={2.2} />
          <Path path="M22.8 53.6 L23.6 52.6 L24.4 53.8 L25.2 52.9" style="stroke" strokeWidth={0.5} color="#c9ccd2" />
          <Circle cx={24} cy={54} r={3.8} style="stroke" strokeWidth={1.2} color={ORANGE} />
        </Group>
      );
    case 'cord':
      return (
        <Group>
          <FloorShadow cx={43} y={58} w={70} h={3} opacity={0.4} />
          {/* the split jacket with the inner conductors showing */}
          <Conductor d="M33 47.5 Q42 41.5 51 47.5" w={1.5} color="#3a7bd5" />
          <Conductor d="M33 49 Q42 50 51 49" w={1.5} color="#9a5a22" />
          <Conductor d="M33 50.5 Q42 57 51 50.5" w={1.5} color="#3fa860" />
          <Jacket d="M6 51 Q20 40 34 49" w={6} />
          <Jacket d="M50 49 Q64 57 80 45" w={6} />
          {/* the frayed jacket ends */}
          <Path path="M32 45.6 L34.6 46.6 L33.4 48 L35.4 49.4 L33.6 50.6 L35 52.2 L32.4 52.4" color="#26282d" />
          <Path path="M52 45.8 L49.4 47 L51 48.4 L48.8 49.6 L50.8 50.8 L49.6 52.4 L52.4 52.6" color="#26282d" />
        </Group>
      );
    case 'mic':
      return (
        <Group>
          <FloorShadow cx={46} y={62} w={56} h={3} opacity={0.45} />
          {/* the cable and its connector, the body, then the ball grille */}
          <Jacket d="M66 60 Q74 62 80 58" w={2.2} />
          <Group transform={[{ translateX: 30 }, { translateY: 40 }, { rotate: 0.5 }]}>
            <RoundedRect x={30} y={-3.2} width={8} height={6.4} r={1}>
              <LinearGradient start={vec(30, -3.2)} end={vec(30, 3.2)} colors={['#eef1f6', '#9aa0aa', '#5d626b']} />
            </RoundedRect>
            <Path path="M6 -5.2 L30 -3.4 L30 3.4 L6 5.2 Z">
              <LinearGradient start={vec(0, -5.2)} end={vec(0, 5.2)} colors={['#4a4d55', '#24262c', '#111215']} />
            </Path>
            <Path path="M6 -5.2 L30 -3.4 L30 3.4 L6 5.2 Z" style="stroke" strokeWidth={0.6} color="#050506" />
            <Line p1={vec(14, -4.6)} p2={vec(14, 4.6)} color="rgba(255,255,255,0.12)" strokeWidth={0.5} />
            <Circle cx={-2} cy={0} r={8.5}>
              <RadialGradient c={vec(-5, -3.5)} r={11} colors={['#eef1f6', '#a3a7b0', '#4a4e57']} />
            </Circle>
            <Path path="M-10 -3 L6 -3 M-10.4 0 L6.4 0 M-10 3 L6 3 M-5 -8 L-5 8 M-2 -8.5 L-2 8.5 M1 -8 L1 8" style="stroke" strokeWidth={0.35} color="rgba(30,32,36,0.55)" />
            <Rect x={5} y={-5.6} width={1.6} height={11.2} color="#8a8f99" />
            <Circle cx={-2} cy={0} r={8.5} style="stroke" strokeWidth={0.6} color="#1b1c20" />
          </Group>
        </Group>
      );
    case 'distro':
      return (
        <Group>
          {/* the puddle under and around the box */}
          <Oval x={4} y={54} width={62} height={10} color="rgba(111,168,255,0.28)" />
          <Oval x={4} y={54} width={62} height={10} style="stroke" strokeWidth={0.5} color="rgba(190,220,255,0.55)" />
          <Path path="M12 58 Q24 55.5 36 57" style="stroke" strokeWidth={0.8} strokeCap="round" color="rgba(235,245,255,0.5)" />
          <FloorShadow cx={34} y={58} w={42} h={3} />
          {/* the steel box: outlets across the front, a breaker row, the feet */}
          <Body x={14} y={30} w={40} h={27} r={2.5} ramp={MAT.steel} />
          <Rect x={16} y={32} width={36} height={6} color="#14161a" />
          {[19, 25, 31, 37, 43].map((x) => (
            <RoundedRect key={x} x={x} y={33} width={3.4} height={4} r={0.6} color="#d9dbdf" />
          ))}
          <Led x={49} y={35} r={1} color="#ffb347" />
          <Outlet x={18} y={41} />
          <Outlet x={30} y={41} />
          <Outlet x={42} y={41} />
          {/* drops of water on the lid */}
          {[
            [22, 30.4],
            [40, 30.2],
            [47, 31],
          ].map(([x, y]) => (
            <Circle key={x} cx={x} cy={y} r={0.9} color="rgba(160,200,255,0.85)" />
          ))}
        </Group>
      );
    case 'breaker':
      return (
        <Group>
          {/* the panel with its door closed: hinges left, the flush latch with its lock right,
              the circuit directory card and the electrical warning label */}
          <Body x={10} y={26} w={38} h={38} r={2} ramp={['#6b707a', '#4b4f57', '#353840', '#26282e']} />
          <Rect x={12.5} y={28.5} width={33} height={33} color="rgba(0,0,0,0.12)" />
          <Rect x={12.5} y={28.5} width={33} height={33} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.6)" />
          <Line p1={vec(13, 29)} p2={vec(45, 29)} color="rgba(255,255,255,0.18)" strokeWidth={0.5} />
          {[33, 55].map((y) => (
            <Rect key={y} x={11} y={y} width={2} height={4} color="#a3a7b0" />
          ))}
          <RoundedRect x={40} y={41} width={4.2} height={8} r={1} color="#1b1c20" />
          <Circle cx={42.1} cy={45} r={1} color="#c9ccd2" />
          <RoundedRect x={17} y={33} width={18} height={12} r={0.8} color="#e8e2c8" />
          {[36, 38.5, 41].map((y) => (
            <Line key={y} p1={vec(18.5, y)} p2={vec(33.5, y)} color="rgba(60,60,60,0.7)" strokeWidth={0.4} />
          ))}
          <Path path="M26 49 L31 57.5 L21 57.5 Z" color="#ffd24d" />
          <Path path="M26 49 L31 57.5 L21 57.5 Z" style="stroke" strokeWidth={0.5} color="#1b1c20" />
          <Path path="M26.6 51.2 L24.8 54.2 L26.6 54.2 L25.4 56.6" style="stroke" strokeWidth={0.6} color="#1b1c20" />
        </Group>
      );
    case 'amp':
      return (
        <Group>
          {/* a two-unit rack amp: ears with screws, the front grab bars, vents, meters, knobs, switch */}
          <Body x={6} y={33} w={62} h={23} r={1.6} ramp={MAT.steel} />
          {[6, 64].map((x) => (
            <Group key={x}>
              <Rect x={x} y={33} width={4} height={23} color="#3b3f47" />
              <Screw x={x + 2} y={37} r={1} />
              <Screw x={x + 2} y={52} r={1} />
            </Group>
          ))}
          <Tube d="M12 35 L12 54" w={1.6} base="#c9ccd3" />
          <Tube d="M62 35 L62 54" w={1.6} base="#c9ccd3" />
          <Vents x={16} y={37} w={22} h={14} n={7} />
          {[0, 1, 2, 3].map((i) => (
            <Led key={i} x={42 + i * 3} y={39} r={0.9} color={i < 3 ? '#5bff85' : '#2a2c31'} on={i < 3} />
          ))}
          <Knob x={45} y={48} r={2.6} />
          <Knob x={53} y={48} r={2.6} angle={0.4} />
          <RoundedRect x={56.5} y={37} width={3} height={4} r={0.6} color="#1b1c20" />
          {/* the warm top: a faint, still shimmer of heat (no flame) */}
          <Path path="M24 31 Q22 28.5 24.5 27 M36 31 Q34 28.5 36.5 27 M48 31 Q46 28.5 48.5 27" style="stroke" strokeWidth={0.7} strokeCap="round" color="rgba(255,190,120,0.45)" />
        </Group>
      );
    case 'rack_smoke':
      return (
        <Group>
          {/* a soft, still plume of smoke rising from the rack top (no flame) */}
          {[
            [36, 37, 12, 7, 0.34],
            [40, 31, 15, 9, 0.28],
            [45, 25, 18, 9, 0.2],
            [33, 27, 11, 7, 0.16],
          ].map(([x, y, w, h, a]) => (
            <Oval key={`${x}-${y}`} x={x - w / 2} y={y - h / 2} width={w} height={h} color={`rgba(170,174,184,${a})`}>
              <BlurMask blur={2.4} style="normal" />
            </Oval>
          ))}
          <FloorShadow cx={36} y={64} w={40} h={3} />
          {/* the rack case: the shell, the rails with screws, two units inside */}
          <Body x={16} y={40} w={40} h={24} r={2} ramp={['#3c3f46', '#2a2c32', '#1d1e22', '#141518']} />
          <Rect x={19} y={42.5} width={34} height={19.5} color="#0b0c0f" />
          {[0, 1].map((i) => (
            <Group key={i}>
              <Body x={20} y={44 + i * 9} w={32} h={7.5} r={0.8} ramp={MAT.steel} shadow={false} />
              <Vents x={24} y={45.5 + i * 9} w={14} h={4.5} n={5} />
              <Led x={46} y={47.7 + i * 9} r={0.8} color="#ffb347" on={false} />
            </Group>
          ))}
          {[42.8, 61.4].map((y) => (
            <Group key={y}>
              <Circle cx={21} cy={y} r={0.5} color="#9aa0aa" />
              <Circle cx={51} cy={y} r={0.5} color="#9aa0aa" />
            </Group>
          ))}
        </Group>
      );
    case 'battery':
      return (
        <Group>
          <FloorShadow cx={30} y={59} w={40} h={3} />
          {/* the pack: its sides bulged out, the seam lifting, the contact plate */}
          <RoundedRect x={23} y={29.5} width={12} height={4} r={1}>
            <LinearGradient start={vec(23, 29.5)} end={vec(23, 33.5)} colors={['#5a5f69', '#262930']} />
          </RoundedRect>
          {[26, 30.5].map((x) => (
            <Rect key={x} x={x} y={30.4} width={1.6} height={2.2} color="#e7c56e" />
          ))}
          <Path path="M14 33.5 Q7 46 14 58.5 L44 58.5 Q51 46 44 33.5 Z">
            <LinearGradient start={vec(10, 33)} end={vec(48, 59)} colors={['#4a4d55', '#2c2e34', '#15161a']} />
          </Path>
          <Path path="M12 38 Q9.5 46 12 54" style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.18)" />
          <RoundedRect x={17} y={39} width={24} height={9} r={1} color="#2a4a7a" />
          <Line p1={vec(19, 42)} p2={vec(35, 42)} color="rgba(255,255,255,0.4)" strokeWidth={0.5} />
          <Line p1={vec(19, 44.6)} p2={vec(31, 44.6)} color="rgba(255,255,255,0.3)" strokeWidth={0.5} />
          <Path path="M14 33.5 Q7 46 14 58.5 L44 58.5 Q51 46 44 33.5 Z" style="stroke" strokeWidth={1.2} color={ORANGE} />
          <Stroke d="M30 49.5 L28 52.5 L31 55 L29 58" color={ORANGE} w={1.1} />
        </Group>
      );
    case 'lock':
      return (
        <Group>
          {/* the disconnect switch box, its lever down at OFF, the hasp through it */}
          <Body x={12} y={28} w={24} h={34} r={2} ramp={['#6b707a', '#4b4f57', '#353840', '#26282e']} />
          <Rect x={14} y={30} width={20} height={30} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.6)" />
          <RoundedRect x={20} y={34} width={8} height={18} r={1.2} color="#1b1c20" />
          <RoundedRect x={21.2} y={44} width={5.6} height={7} r={1}>
            <LinearGradient start={vec(21, 44)} end={vec(27, 51)} colors={['#f0574a', '#c4372a', '#8a1e14']} />
          </RoundedRect>
          <Tube d="M28 49 L39 49" w={1.6} base="#c9ccd3" />
          {/* the padlock (the KEY's lock yellow) */}
          <Tube d="M40 45 L40 41 Q40 37 44 37 Q48 37 48 41 L48 45" w={1.5} base="#d9dce2" />
          <Body x={37.5} y={44} w={13} h={11} r={1.8} ramp={['#ffe29a', LOCK, '#c9921a', '#8a6210']} />
          <RoundRecess cx={44} cy={49.5} r={1.3} />
          {/* the tag on its tie, with the signer's lines */}
          <Line p1={vec(50, 51)} p2={vec(56, 54)} color="#9aa0aa" strokeWidth={0.8} />
          <PaperTag x={56} y={50} w={20} h={14} fill="#e8e2c8" edge="#6a6250" />
          <Circle cx={58.6} cy={53} r={1} color="#6a6250" />
          <Rect x={61} y={52} width={13} height={2.6} color="#c4372a" />
          <Line p1={vec(59.5, 57.6)} p2={vec(73, 57.6)} color="#5a5a5a" strokeWidth={0.6} />
          <Line p1={vec(59.5, 60.6)} p2={vec(70, 60.6)} color="#5a5a5a" strokeWidth={0.6} />
        </Group>
      );
    case 'rack_cord':
      return (
        <Group>
          <FloorShadow cx={27} y={64} w={38} h={3} />
          {/* an open metal rack frame: rails with their tapped holes, one unit fitted */}
          <Body x={10} y={28} w={34} h={36} r={1.5} ramp={MAT.steel} />
          <Rect x={14} y={31} width={26} height={30} color="#0b0c0f" />
          {[12, 40].map((x) => (
            <Group key={x}>
              <Rect x={x} y={29} width={2.6} height={34}>
                <LinearGradient start={vec(x, 0)} end={vec(x + 2.6, 0)} colors={['#c9ccd3', '#8a8f99']} />
              </Rect>
              {[33, 38, 43, 48, 53, 58].map((y) => (
                <Circle key={y} cx={x + 1.3} cy={y} r={0.45} color="#1b1c20" />
              ))}
            </Group>
          ))}
          <Body x={15} y={35} w={24} h={8} r={0.8} ramp={MAT.steel} shadow={false} />
          <Vents x={18} y={37} w={12} h={4} n={4} />
          {/* a cord with a split jacket, its bare conductors against the rack rail */}
          <Jacket d="M80 60 Q66 62 56 59" w={5} />
          <Conductor d="M56 58 Q50 57 43.5 57.5" w={1.2} color="#ffb347" />
          <Conductor d="M56 60 Q50 61.5 43.5 60" w={1.2} color="#6fa8ff" />
          <Path path="M44 57 L43 57.5 L44 58 M44 59.5 L43 60 L44 60.5" style="stroke" strokeWidth={0.5} color="#e7c56e" />
        </Group>
      );
    default:
      return null;
  }
}

function Drawing() {
  return (
    <Group>
      {ITEMS.map((it, i) => {
        const t = tileAt(i);
        return (
          <Group key={it.cardId}>
            <Panel x={t.x} y={t.y} w={TILE.w} h={TILE.h} r={7} stroke={it.critical ? 'rgba(255,107,94,0.55)' : INK.panelEdge} sw={1.2} />
            <Group transform={[{ translateX: t.x }, { translateY: t.y }]}>
              <Rect x={3} y={20} width={TILE.w - 6} height={TAG_DY - 21}>
                <LinearGradient start={vec(0, 20)} end={vec(0, TAG_DY - 1)} colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.025)']} />
              </Rect>
              <Icon icon={it.icon} />
              <Line p1={vec(6, TAG_DY - 1)} p2={vec(TILE.w - 6, TAG_DY - 1)} color="#23252b" strokeWidth={1} />
              <Line p1={vec(6, TAG_DY - 0.2)} p2={vec(TILE.w - 6, TAG_DY - 0.2)} color="rgba(255,255,255,0.04)" strokeWidth={0.6} />
            </Group>
            <Badge cx={t.x + 11} cy={t.y + 11} r={8} />
            {it.critical ? <StopMark cx={t.x + TILE.w - 10} cy={t.y + 10} r={7} /> : null}
          </Group>
        );
      })}
      <Panel x={LEGEND.x} y={LEGEND.y} w={TILE.w} h={TILE.h} r={7} fill="#0d0e12" stroke={INK.panelEdge} />
      {(['routine', 'remove', 'emergency'] as const).map((r, i) => (
        <Group key={r}>
          <Panel x={LEGEND.x + 4} y={LEGEND.y + 19 + i * 20} w={TILE.w - 8} h={15} r={3} fill="#121318" stroke={RESPONSE[r].color} sw={1} />
          <Recess x={LEGEND.x + 6.4} y={LEGEND.y + 25 + i * 20} w={2.4} h={2.4} r={1.2} />
        </Group>
      ))}
    </Group>
  );
}

export function ItemsFigure({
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
  /** Says whether a card is answered right. With it, an item's response tag
   *  shows only then (a wrong pick no longer gives the response away). Without
   *  it the tag shows after any choice, as before. */
  isRight?: (cardId: string) => boolean;
  openId?: string;
  onOpen: (cardId: string) => void;
}) {
  const chosen = (cardId: string) => (answers[cardId]?.length ?? 0) > 0;
  const shown = isRight ?? chosen;
  return (
    <BFigure
      num={10}
      box={BOX}
      figureAnchor="sa.10.items"
      keyAnchor="sa.10.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${tagWords(shown)}`}
      draw={() => <Drawing />}
      labels={[...LABELS, ...tagLabels(shown)]}
      spots={ITEMS.map((it, i) => ({ cardId: it.cardId, name: `Item ${it.n}, ${it.short.toLowerCase()}`, ...tileAt(i), w: TILE.w, h: TILE.h }))}
      marks={[
        { id: 'sa.10.earth_pin', ...MARK_EARTH_PIN },
        { id: 'sa.10.lock_tag', ...MARK_LOCK_TAG },
      ]}
      openId={openId}
      onOpen={onOpen}
    />
  );
}
