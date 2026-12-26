/**
 * Safety Inspector scene — HOW IT LOOKS. Skia draws the environment's plan
 * (geometry.ts: rooms, zones, fixtures, each fixture tied to a KEY line); the
 * zone words and the object badges are React Native views over the canvas.
 *
 * Each object is a lettered badge at its `at` position and a 44 pt touch
 * spot: tap it to inspect that object. Where two badges stand closer than
 * 44 pt, their touch areas meet halfway instead of overlapping (spots.ts,
 * audit S-C-009), so a tap opens the nearer object. The badges themselves
 * never move. The list under the drawing does the
 * same without the drawing (no tap-only task). A badge's look follows the
 * learner's own status only (not yet seen / inspected / action chosen); in
 * guided practice a hazard also carries a diamond "!" marker, and in the
 * final inspection nothing is marked. Static: no motion, no sound.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): each plan is a
 * real floor plan — wall poché with lit inner faces, wood / carpet / concrete
 * floors or mown grass, and every fixture drawn as the real object seen from
 * above (consoles, desks, speakers, stage decks with their lip, seat rows,
 * aisle runners, stairs, lifts, tents, towers, distro on its mat, ramps,
 * lanes, a dock edge, a trailer, a van…). The KEY's colors stay on each
 * fixture's outline, so each swatch still matches what is drawn. The art is
 * the same in guided practice and in the final inspection, and it only ever
 * shows neutral equipment: no hazard state is drawn (the objects' state is
 * read on their cards), so the plan never gives an answer away.
 */
import type { ReactNode } from 'react';
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Pressable, Text, View } from 'react-native';
import { fonts } from '../../../../../theme/tokens';
import { Body, Knob, Led, MAT, Recess, Screw } from '../../../grounding/art/sharedB/finish';
import { FigLabels, FigureCanvas, figFont } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import type { InspectEnvironment, InspectObject } from '../../labTypes';
import { STATUS_WORDS, markerShown, objectA11yLabel, objectLetter, type InspectMode, type ObjectStatus } from '../../engine/inspection';
import { AisleRunner, CableProtector, Console, ExitDoor, RampTop, Room, RoadCase, SMAT, SeatRow, StageDeck } from '../sharedA/objects';
import { SpeakerOnStandTop } from '../sharedA/gear';
import { BOX, ROOM_TABLE, SCENES, keySwatches, objectPoint, type Shape } from './geometry';
import { BADGE, SPOT, spotRects } from './spots';

/** The diamond "!" marker: its size, and its inset from the corner of the
 *  badge's 44 pt square (up and to the right of the badge). */
const MARK = 15;
const MARK_INSET = 2;
const f2 = (n: number) => n.toFixed(2);
type B = { x: number; y: number; w: number; h: number };
type RectShape = Extract<Shape, { kind: 'rect' }>;
type LineShape = Extract<Shape, { kind: 'line' }>;

const BLACK = ['#4a4d55', '#2c2e34', '#1b1c20', '#111215'] as const;
const WOOD = ['#8a6a44', '#6e5232', '#5a4228', '#45321e'] as const;
const FABRIC = ['#d8d6cc', '#b9b7ad', '#9a988f', '#7e7c74'] as const;

function arrowTip(x1: number, y1: number, x2: number, y2: number): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - 8 * Math.cos(a);
  const by = y2 - 8 * Math.sin(a);
  return `M${x2} ${y2} L${bx + 4.5 * Math.sin(a)} ${by - 4.5 * Math.cos(a)} L${bx - 4.5 * Math.sin(a)} ${by + 4.5 * Math.cos(a)} Z`;
}

/** A straight line's two ends, from 'Mx y Vy2' or 'Mx y Hx2'. */
function ends(d: string): { x1: number; y1: number; x2: number; y2: number } | null {
  const m = /^M\s*([\d.]+)\s+([\d.]+)\s*([VH])\s*([\d.]+)$/.exec(d.trim());
  if (!m) return null;
  const x1 = Number(m[1]);
  const y1 = Number(m[2]);
  return m[3] === 'V' ? { x1, y1, x2: x1, y2: Number(m[4]) } : { x1, y1, x2: Number(m[4]), y2: y1 };
}

/* ── room shells ─────────────────────────────────────────────────────────── */

function Grass({ b }: { b: B }) {
  let stripes = '';
  for (let y = b.y + 4; y < b.y + b.h - 4; y += 22) stripes += `M${b.x + 3} ${y} h${b.w - 6} v11 h${-(b.w - 6)} Z `;
  let blades = '';
  for (let i = 0; i < 360; i++) {
    const bx = b.x + 4 + ((i * 47) % (b.w - 8));
    const by = b.y + 4 + ((i * 71) % (b.h - 8));
    blades += `M${f2(bx)} ${f2(by)} l0.6 -1.5 `;
  }
  return (
    <Group>
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={3}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.4, b.y + b.h)} colors={['#1a2418', '#141d13', '#10170f']} />
      </RoundedRect>
      <Path path={stripes} color="rgba(255,255,255,0.018)" />
      <Path path={blades} style="stroke" strokeWidth={0.35} color="rgba(150,200,130,0.12)" />
      {/* the perimeter fence: posts and mesh */}
      <RoundedRect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={b.h - 2} r={3} style="stroke" strokeWidth={0.8} color="#4a5a48">
        <DashPathEffect intervals={[1.2, 1.2]} />
      </RoundedRect>
    </Group>
  );
}

/** A room inside the floor: wall poché with its floor; a booth gets acoustic
 *  panels on its walls and a mic stand base; a meeting room a table and chairs. */
function InnerRoom({ b, kind }: { b: B; kind: 'room' | 'booth' }) {
  return (
    <Group>
      <Room b={b} wall={4} floor={kind === 'booth' ? 'wood' : 'carpet'} />
      {kind === 'booth' ? (
        <Group>
          {[0, 1, 2, 3].map((i) => (
            <RoundedRect key={`t${i}`} x={b.x + 10 + i * 24} y={b.y + 4.5} width={18} height={2.6} r={0.8} color="#4a4258" />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <RoundedRect key={`l${i}`} x={b.x + 4.5} y={b.y + 14 + i * 26} width={2.6} height={18} r={0.8} color="#4a4258" />
          ))}
          <Circle cx={b.x + 52} cy={b.y + 104} r={5} color="rgba(0,0,0,0.4)" />
          <Circle cx={b.x + 51} cy={b.y + 103} r={4.4}>
            <RadialGradient c={vec(b.x + 49.5, b.y + 101.5)} r={6} colors={['#6b707a', '#2c2e34', '#111215']} />
          </Circle>
        </Group>
      ) : (
        <Group>
          {/* the table sits under the ceiling speaker, which is drawn over it (C4: geometry ROOM_TABLE) */}
          <Body x={b.x + ROOM_TABLE.dx} y={b.y + ROOM_TABLE.dy} w={ROOM_TABLE.w} h={ROOM_TABLE.h} r={8} ramp={WOOD} />
          {[-12, 0, 12].map((dx) => (
            <Group key={dx}>
              <RoundedRect x={b.x + ROOM_TABLE.dx + ROOM_TABLE.w / 2 + dx - 4} y={b.y + ROOM_TABLE.dy - 8} width={8} height={6} r={2} color="#3a3e48" />
              <RoundedRect x={b.x + ROOM_TABLE.dx + ROOM_TABLE.w / 2 + dx - 4} y={b.y + ROOM_TABLE.dy + ROOM_TABLE.h + 2} width={8} height={6} r={2} color="#3a3e48" />
            </Group>
          ))}
        </Group>
      )}
    </Group>
  );
}

/* ── fixtures, seen from above ───────────────────────────────────────────── */

function Desk({ b }: { b: B }) {
  const n = b.w > 100 ? 2 : 1;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.5} ramp={WOOD} />
      <Line p1={vec(b.x + 2, b.y + 0.9)} p2={vec(b.x + b.w - 2, b.y + 0.9)} color="rgba(255,236,200,0.3)" strokeWidth={0.5} />
      {/* the screens along the back edge, on their feet */}
      {Array.from({ length: n }, (_, i) => {
        const sx = b.x + b.w * (n === 1 ? 0.3 : 0.25 + i * 0.32);
        return (
          <Group key={i}>
            <RoundedRect x={sx + 6} y={b.y + 4} width={8} height={4} r={1} color="#2c2e34" />
            <Body x={sx} y={b.y + 2} w={20} h={3} r={0.8} ramp={BLACK} shadow={false} />
          </Group>
        );
      })}
      {/* the keyboard and mouse */}
      <RoundedRect x={b.x + b.w * 0.32} y={b.y + b.h - 8} width={Math.min(24, b.w * 0.3)} height={5} r={0.8} color="#c9ccd3" />
      <Oval x={b.x + b.w * 0.32 + Math.min(24, b.w * 0.3) + 3} y={b.y + b.h - 7.5} width={3.4} height={4.4} color="#c9ccd3" />
      {b.w > 100 ? (
        <Group>
          {/* an audio interface and two mics on desk stands */}
          <Body x={b.x + 8} y={b.y + 12} w={18} h={8} r={1} ramp={MAT.steel} />
          <Knob x={b.x + 13} y={b.y + 16} r={1.6} />
          <Knob x={b.x + 20} y={b.y + 16} r={1.6} angle={0.5} />
          {[b.x + b.w - 30, b.x + b.w - 14].map((mx) => (
            <Group key={mx}>
              <Circle cx={mx} cy={b.y + b.h - 10} r={4} color="#2c2e34" />
              <Circle cx={mx} cy={b.y + b.h - 10} r={2.4}>
                <RadialGradient c={vec(mx - 0.8, b.y + b.h - 11)} r={3.4} colors={['#eef1f6', '#9aa0ab', '#4a4e57']} />
              </Circle>
            </Group>
          ))}
        </Group>
      ) : null}
    </Group>
  );
}

function Speaker({ b }: { b: B }) {
  let holes = '';
  const gy = b.y + b.h * 0.55;
  for (let y = gy + 1; y < b.y + b.h - 1; y += 1.3) holes += `M${f2(b.x + 1.6)} ${f2(y)} L${f2(b.x + b.w - 1.6)} ${f2(y)} `;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.6} ramp={BLACK} />
      <Rect x={b.x + 1} y={gy} width={b.w - 2} height={b.y + b.h - 1 - gy} color="#0b0c0f" />
      <Path path={holes} style="stroke" strokeWidth={0.35} color="rgba(150,156,168,0.5)" />
      <Recess x={b.x + b.w * 0.3} y={b.y + 2} w={b.w * 0.4} h={2} r={0.8} />
    </Group>
  );
}

function Stairs({ b }: { b: B }) {
  let treads = '';
  for (let y = b.y + 4; y < b.y + b.h - 1; y += 4) treads += `M${b.x + 1.5} ${y} L${b.x + b.w - 3.5} ${y} `;
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#3a3d44', '#2a2c32', '#1d1e22']} />
      </Rect>
      <Path path={treads} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.7)" />
      <Path path={treads} style="stroke" strokeWidth={0.3} color="rgba(255,255,255,0.12)" />
      <Rect x={b.x + b.w - 2.6} y={b.y + 1} width={1.6} height={b.h - 2} color="#b6bbc4" />
    </Group>
  );
}

function Wedge({ b }: { b: B }) {
  return (
    <Group>
      <Path path={`M${b.x} ${b.y + b.h} L${b.x + 2} ${b.y + 1} L${b.x + b.w * 0.62 - 2} ${b.y + 1} L${b.x + b.w * 0.62} ${b.y + b.h} Z`}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#4a4d55', '#1b1c20']} />
      </Path>
      <Path path={`M${b.x + 3} ${b.y + 3} L${b.x + b.w * 0.62 - 3} ${b.y + 3}`} style="stroke" strokeWidth={0.5} color="rgba(150,156,168,0.6)" />
      {/* the vocal mic on its round-base stand */}
      <Circle cx={b.x + b.w * 0.84} cy={b.y + b.h / 2} r={3.4} color="#2c2e34" />
      <Line p1={vec(b.x + b.w * 0.84, b.y + b.h / 2)} p2={vec(b.x + b.w * 0.74, b.y + 2)} color="#8d929c" strokeWidth={0.9} />
      <Circle cx={b.x + b.w * 0.74} cy={b.y + 2} r={1.2} color="#c9ccd3" />
    </Group>
  );
}

function Platform({ b }: { b: B }) {
  const p = { x: b.x + b.w * 0.18, y: b.y + b.h * 0.2, w: b.w * 0.64, h: b.h * 0.6 };
  let plate = '';
  for (let y = p.y + 2.5; y < p.y + p.h - 1; y += 2.4) for (let x = p.x + 2 + ((y - p.y) % 4.8 > 2.4 ? 1.2 : 0); x < p.x + p.w - 1.5; x += 2.4) plate += `M${f2(x - 0.5)} ${f2(y + 0.3)} L${f2(x + 0.5)} ${f2(y - 0.3)} `;
  return (
    <Group>
      <Body x={p.x} y={p.y} w={p.w} h={p.h} r={1} ramp={['#d9dce2', '#a3a7b0', '#7c808a', '#5d626b']} />
      <Path path={plate} style="stroke" strokeWidth={0.35} color="rgba(40,44,52,0.5)" />
      <Rect x={p.x + 1.2} y={p.y + 1.2} width={p.w - 2.4} height={p.h - 2.4} style="stroke" strokeWidth={1.2} color="#ffb347" />
      {[p.x + 1.2, p.x + p.w - 1.2].map((x) => [p.y + 1.2, p.y + p.h - 1.2].map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1} color="#e9eaee" />))}
    </Group>
  );
}

function Lamp({ b }: { b: B }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return (
    <Group>
      {[90, 210, 330].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return <Line key={deg} p1={vec(cx, cy)} p2={vec(cx + Math.cos(a) * 7, cy - Math.sin(a) * 7)} color="#6b707a" strokeWidth={0.9} />;
      })}
      <Circle cx={cx} cy={cy} r={6} color="rgba(255,198,77,0.25)">
        <BlurMask blur={3} style="normal" />
      </Circle>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.5} ramp={['#ffe29a', '#ffc64d', '#c9921a', '#8a6210']} />
      <Rect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} color="#fff6d8" opacity={0.75} />
    </Group>
  );
}

function Seats({ b }: { b: B }) {
  const rows: ReactNode[] = [];
  const depth = 8;
  const step = b.h > 40 ? 12 : 11;
  for (let y = b.y + 2; y + depth <= b.y + b.h - 1; y += step) rows.push(<SeatRow key={y} b={{ x: b.x + 2, y, w: b.w - 4, h: depth }} pitch={8.4} />);
  return <Group>{rows}</Group>;
}

function Storage({ b }: { b: B }) {
  return (
    <Group>
      <Room b={b} wall={3} floor="concrete" />
      {[0, 1, 2].map((i) => (
        <Body key={i} x={b.x + 5} y={b.y + 6 + i * 16} w={10} h={13} r={0.8} ramp={MAT.steel} />
      ))}
      {/* the dolly: a carpeted deck on four casters */}
      <Body x={b.x + 26} y={b.y + b.h - 30} w={22} h={16} r={1.5} ramp={['#5a5f69', '#3b3f47', '#262930', '#1a1c21']} />
      <Rect x={b.x + 28} y={b.y + b.h - 28} width={18} height={12} color="#1f2a3a" />
      {[b.x + 27.5, b.x + 46.5].map((x) => [b.y + b.h - 29, b.y + b.h - 15].map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.4} color="#c9ccd3" />))}
    </Group>
  );
}

function Rug({ b }: { b: B }) {
  return (
    <Group>
      <RoundedRect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} r={8}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h)} colors={['#24302a', '#1c2621']} />
      </RoundedRect>
      {[
        [0.25, 0.35, '#3a5a8a'],
        [0.5, 0.6, '#8a6a2a'],
        [0.75, 0.35, '#7a3a4a'],
      ].map(([tx, ty, c]) => (
        <Circle key={String(c)} cx={b.x + b.w * Number(tx)} cy={b.y + b.h * Number(ty)} r={7} color={String(c)} opacity={0.45} />
      ))}
      <Body x={b.x + b.w - 22} y={b.y + b.h - 15} w={16} h={9} r={2} ramp={WOOD} />
    </Group>
  );
}

function Panel({ b, light = false }: { b: B; light?: boolean }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1} ramp={light ? MAT.lightPlastic : ['#6b707a', '#4b4f57', '#353840', '#26282e']} />
      <Rect x={b.x + 1.6} y={b.y + 1.6} width={b.w - 3.2} height={b.h - 3.2} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.6)" />
      <RoundedRect x={b.x + b.w - 3.4} y={b.y + b.h / 2 - 2} width={1.6} height={4} r={0.6} color="#1b1c20" />
      <Path path={`M${b.x + b.w * 0.4} ${b.y + b.h * 0.3} l2 3.4 h-4 Z`} color="#ffd24d" />
    </Group>
  );
}

function RoofStage({ b }: { b: B }) {
  let grid = '';
  for (let gx = b.x + 18; gx < b.x + b.w - 6; gx += 18) grid += `M${f2(gx)} ${b.y + 5} L${f2(gx)} ${b.y + b.h - 5} `;
  grid += `M${b.x + 5} ${f2(b.y + b.h / 2)} L${b.x + b.w - 5} ${f2(b.y + b.h / 2)} `;
  return (
    <Group>
      <StageDeck b={{ x: b.x + 3, y: b.y + 3, w: b.w - 6, h: b.h - 6 }} seam={24} />
      <RoundedRect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={b.h - 2} r={3} color="rgba(190,196,210,0.07)" />
      <Path path={grid} style="stroke" strokeWidth={0.9} color="rgba(182,187,196,0.55)" />
      {[
        [b.x + 2, b.y + 2],
        [b.x + b.w - 8, b.y + 2],
        [b.x + 2, b.y + b.h - 8],
        [b.x + b.w - 8, b.y + b.h - 8],
      ].map(([tx, ty]) => (
        <Body key={`${tx}-${ty}`} x={tx} y={ty} w={6} h={6} r={0.6} ramp={MAT.alu} />
      ))}
    </Group>
  );
}

function Canopy({ b, peak, tint = FABRIC, alpha = 1 }: { b: B; peak: boolean; tint?: readonly string[]; alpha?: number }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const seams = peak
    ? `M${b.x + 2} ${b.y + 2} L${cx} ${cy} L${b.x + b.w - 2} ${b.y + 2} M${b.x + 2} ${b.y + b.h - 2} L${cx} ${cy} L${b.x + b.w - 2} ${b.y + b.h - 2}`
    : `M${b.x + b.w / 3} ${b.y + 2} L${b.x + b.w / 3} ${b.y + b.h - 2} M${b.x + (2 * b.w) / 3} ${b.y + 2} L${b.x + (2 * b.w) / 3} ${b.y + b.h - 2}`;
  return (
    <Group opacity={alpha}>
      <Body x={b.x + 1} y={b.y + 1} w={b.w - 2} h={b.h - 2} r={2} ramp={tint} />
      <Path path={seams} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.2)" />
      {[
        [b.x + 2.5, b.y + 2.5],
        [b.x + b.w - 2.5, b.y + 2.5],
        [b.x + 2.5, b.y + b.h - 2.5],
        [b.x + b.w - 2.5, b.y + b.h - 2.5],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} color="#c9ccd2" />
      ))}
    </Group>
  );
}

function Foh({ b }: { b: B }) {
  return (
    <Group>
      <Canopy b={b} peak tint={['#5a7a96', '#466580', '#38526a', '#2a3e52']} />
      {/* the wind readout's mast at the corner: a cup anemometer from above */}
      <Line p1={vec(b.x + b.w - 3, b.y + 3)} p2={vec(b.x + b.w + 4, b.y - 4)} color="#c9ccd3" strokeWidth={0.8} />
      {[0, 120, 240].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const px = b.x + b.w + 4 + Math.cos(a) * 3.4;
        const py = b.y - 4 + Math.sin(a) * 3.4;
        return (
          <Group key={deg}>
            <Line p1={vec(b.x + b.w + 4, b.y - 4)} p2={vec(px, py)} color="#c9ccd3" strokeWidth={0.6} />
            <Circle cx={px} cy={py} r={1.1} color="#9fd0ff" />
          </Group>
        );
      })}
    </Group>
  );
}

function Tower({ b }: { b: B }) {
  const s = Math.min(b.w, 14);
  const tx = b.x + (b.w - s) / 2;
  const ty = b.y + 2;
  return (
    <Group>
      <Body x={b.x} y={b.y + b.h - 12} w={b.w} h={10} r={1} ramp={['#6b6b66', '#55554f', '#45453f', '#35352f']} />
      <Rect x={tx} y={ty} width={s} height={s} style="stroke" strokeWidth={1.6} color="#b6bbc4" />
      <Path path={`M${tx} ${ty} L${tx + s} ${ty + s} M${tx + s} ${ty} L${tx} ${ty + s}`} style="stroke" strokeWidth={0.6} color="#8d929c" />
      <Speaker b={{ x: tx + 2, y: ty + s + 1, w: s - 4, h: 8 }} />
    </Group>
  );
}

function Distro({ b }: { b: B }) {
  let ribs = '';
  for (let x = b.x + 1.5; x < b.x + b.w - 0.5; x += 1.6) ribs += `M${f2(x)} ${b.y + 1} L${f2(x)} ${b.y + b.h - 1} `;
  return (
    <Group>
      <Body x={b.x - 3} y={b.y - 3} w={b.w + 6} h={b.h + 6} r={1.4} ramp={['#2a2b2e', '#1e1f22', '#161719', '#101113']} />
      <Path path={ribs} style="stroke" strokeWidth={0.4} color="rgba(255,255,255,0.06)" />
      <Body x={b.x + 1.5} y={b.y + 2} w={b.w - 3} h={b.h - 4} r={1} ramp={MAT.steel} />
      {[0, 1].map((i) => (
        <Circle key={i} cx={b.x + 5 + i * 6} cy={b.y + b.h / 2} r={1.3} color="#e27a22" />
      ))}
    </Group>
  );
}

function Building({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1} ramp={['#5a5e66', '#474b53', '#3a3d44', '#2c2e34']} />
      <Rect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} color="#2f3238" />
      <Rect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.6)" />
      <Body x={b.x + b.w - 16} y={b.y + 6} w={10} h={8} r={0.8} ramp={MAT.steel} />
      <Rect x={b.x + b.w - 1} y={b.y + b.h / 2 - 5} width={2.4} height={10} color="#c9ccd2" />
    </Group>
  );
}

function Rest({ b }: { b: B }) {
  return (
    <Group>
      {[0, 1].map((i) => (
        <Body key={i} x={b.x + 8} y={b.y + 8 + i * 14} w={b.w - 16} h={4} r={1} ramp={WOOD} />
      ))}
      <Canopy b={{ x: b.x + 2, y: b.y + 2, w: b.w - 4, h: b.h - 4 }} peak={false} tint={['#5a6a5a', '#4a5a4a', '#3a4a3a', '#2c3a2c']} alpha={0.78} />
    </Group>
  );
}

/** A box trailer in plan, its rear to the left, against the dock: the ribbed
 *  roof, the rear frame and the three marker lamps over the doors. Its front
 *  runs off the plan's right edge, so no cab is drawn. */
function TrailerTop({ b }: { b: B }) {
  let ribs = '';
  for (let x = b.x + 9; x < b.x + b.w - 3; x += 6) ribs += `M${f2(x)} ${f2(b.y + 1.5)} L${f2(x)} ${f2(b.y + b.h - 1.5)} `;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.5} ramp={SMAT.truck} outline="#0b0c0f" />
      <Path path={ribs} style="stroke" strokeWidth={0.5} color="rgba(40,44,52,0.45)" />
      <Rect x={b.x} y={b.y} width={2.4} height={b.h} color="#4a4e57" />
      {[b.y + 4, b.y + b.h / 2, b.y + b.h - 4].map((y) => (
        <Circle key={y} cx={b.x + 4.6} cy={y} r={0.9} color="#ff8a1e" />
      ))}
    </Group>
  );
}

function Strip({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.6} ramp={MAT.lightPlastic} />
      {[0, 1, 2, 3].map((i) => (
        <Group key={i}>
          <Rect x={b.x + 4 + i * 5} y={b.y + 2.2} width={0.8} height={2} color="#1b1c20" />
          <Rect x={b.x + 6 + i * 5} y={b.y + 2.2} width={0.8} height={2} color="#1b1c20" />
          <Circle cx={b.x + 5.4 + i * 5} cy={b.y + 5.6} r={0.5} color="#1b1c20" />
        </Group>
      ))}
      <RoundedRect x={b.x + b.w - 3.6} y={b.y + 2} width={2.4} height={4} r={0.6} color="#d8362a" />
    </Group>
  );
}

function Couch({ b }: { b: B }) {
  const side = 8;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={4} ramp={['#5a5070', '#4a4060', '#3a3250', '#2c2640']} />
      <Body x={b.x + side} y={b.y + side} w={b.w - side * 2} h={b.h - side - 2} r={2} ramp={['#6a6080', '#5a5070', '#4a4060', '#3a3250']} shadow={false} />
      <Line p1={vec(b.x + b.w / 2, b.y + side + 1)} p2={vec(b.x + b.w / 2, b.y + b.h - 3)} color="rgba(0,0,0,0.4)" strokeWidth={0.6} />
    </Group>
  );
}

function Charger({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.4} ramp={BLACK} />
      {[0, 1].map((i) => (
        <Recess key={i} x={b.x + 2 + i * 6.5} y={b.y + 2} w={5} h={b.h - 4} r={0.8} />
      ))}
      <Led x={b.x + b.w - 1.8} y={b.y + 2} r={0.7} color="#5bff85" />
    </Group>
  );
}

function Laptop({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.2} ramp={MAT.alu} />
      <Rect x={b.x + 1.5} y={b.y + 1} width={b.w - 3} height={2.4} color="#1b1c20" />
      <Rect x={b.x + 2.5} y={b.y + 5} width={b.w - 5} height={b.h * 0.4} color="rgba(30,32,38,0.6)" />
      <RoundedRect x={b.x + b.w * 0.38} y={b.y + b.h - 4} width={b.w * 0.24} height={2.6} r={0.6} color="rgba(30,32,38,0.4)" />
      {/* the adapter brick beside it */}
      <Body x={b.x + b.w + 3} y={b.y + b.h - 6} w={7} h={4.4} r={0.8} ramp={BLACK} />
    </Group>
  );
}

function CeilingSpeaker({ b }: { b: B }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const r = Math.min(b.w, b.h) / 2;
  let holes = '';
  for (let a = 0; a < 360; a += 30) for (const rr of [r * 0.35, r * 0.6]) holes += `M${f2(cx + Math.cos((a * Math.PI) / 180) * rr)} ${f2(cy + Math.sin((a * Math.PI) / 180) * rr)} l0.3 0 `;
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={r}>
        <RadialGradient c={vec(cx - r * 0.3, cy - r * 0.35)} r={r * 1.5} colors={['#f4f5f7', '#c9ccd2', '#8a8f99']} />
      </Circle>
      <Circle cx={cx} cy={cy} r={r * 0.78} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.4)" />
      <Path path={holes} style="stroke" strokeWidth={0.8} strokeCap="round" color="#4a4e57" />
    </Group>
  );
}

function Ladder({ b }: { b: B }) {
  let treads = '';
  for (let y = b.y + 5; y < b.y + b.h - 2; y += 5) treads += `M${b.x + 2.4} ${y} L${b.x + b.w - 2.4} ${y} `;
  return (
    <Group>
      <Rect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={b.h - 2} color="rgba(0,0,0,0.25)" />
      <Path path={treads} style="stroke" strokeWidth={1.4} color="#a3a7b0" />
      <Rect x={b.x + 0.8} y={b.y} width={1.8} height={b.h} color="#d9dce2" />
      <Rect x={b.x + b.w - 2.6} y={b.y} width={1.8} height={b.h} color="#a3a7b0" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={4} r={1} color="#e27a22" />
    </Group>
  );
}

function Stock({ b }: { b: B }) {
  const ramp = ['#c9a06a', '#a8814e', '#8a6a3e', '#6e5230'];
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w * 0.55} h={b.h} r={0.6} ramp={ramp} />
      <Body x={b.x + b.w * 0.5} y={b.y + 1} w={b.w * 0.5} h={b.h * 0.6} r={0.6} ramp={ramp} />
      <Line p1={vec(b.x + b.w * 0.27, b.y + 0.5)} p2={vec(b.x + b.w * 0.27, b.y + b.h - 0.5)} color="rgba(90,60,20,0.7)" strokeWidth={0.6} />
    </Group>
  );
}

function Holding({ b }: { b: B }) {
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} color="rgba(20,32,26,0.55)" />
      <Body x={b.x + 4} y={b.y + 4} w={b.w - 8} h={9} r={0.8} ramp={MAT.steel} />
      <RoadCase b={{ x: b.x + 6, y: b.y + 20, w: 18, h: 14 }} black />
      <RoadCase b={{ x: b.x + 28, y: b.y + 22, w: 16, h: 12 }} />
    </Group>
  );
}

function Cabinet({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1} ramp={MAT.steel} />
      <Line p1={vec(b.x + b.w / 2, b.y + 2)} p2={vec(b.x + b.w / 2, b.y + b.h - 2)} color="rgba(0,0,0,0.6)" strokeWidth={0.6} />
      <RoundedRect x={b.x + b.w / 2 - 3} y={b.y + b.h / 2 - 3} width={1.4} height={6} r={0.5} color="#c9ccd3" />
      <RoundedRect x={b.x + b.w / 2 + 1.6} y={b.y + b.h / 2 - 3} width={1.4} height={6} r={0.5} color="#c9ccd3" />
    </Group>
  );
}

function Lane({ b, color }: { b: B; color: string }) {
  const vertical = b.h > b.w;
  let chev = '';
  const n = 4;
  for (let i = 0; i < n; i++) {
    if (vertical) {
      const cy = b.y + ((i + 0.5) * b.h) / n;
      chev += `M${f2(b.x + b.w / 2 - 6)} ${f2(cy - 4)} L${f2(b.x + b.w / 2)} ${f2(cy + 2)} L${f2(b.x + b.w / 2 + 6)} ${f2(cy - 4)} `;
    } else {
      const cx = b.x + ((i + 0.5) * b.w) / n;
      chev += `M${f2(cx + 4)} ${f2(b.y + b.h / 2 - 5)} L${f2(cx - 2)} ${f2(b.y + b.h / 2)} L${f2(cx + 4)} ${f2(b.y + b.h / 2 + 5)} `;
    }
  }
  return (
    <Group>
      <Path path={chev} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={color} opacity={0.3} />
      {vertical ? (
        <Group>
          <Rect x={b.x + 1} y={b.y} width={2.2} height={b.h} color={color} opacity={0.75} />
          <Rect x={b.x + b.w - 3.2} y={b.y} width={2.2} height={b.h} color={color} opacity={0.75} />
        </Group>
      ) : (
        <Group>
          <Rect x={b.x} y={b.y + 1} width={b.w} height={2.2} color={color} opacity={0.75} />
          <Rect x={b.x} y={b.y + b.h - 3.2} width={b.w} height={2.2} color={color} opacity={0.75} />
        </Group>
      )}
    </Group>
  );
}

function Van({ b }: { b: B }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={3.5} ramp={SMAT.truck} />
      <RoundedRect x={b.x + b.w - 11} y={b.y + 2} width={6} height={b.h - 4} r={1.5} color="#0e1a26" />
      {[0.2, 0.4, 0.6].map((t) => (
        <Line key={t} p1={vec(b.x + b.w * t, b.y + 2.5)} p2={vec(b.x + b.w * t, b.y + b.h - 2.5)} color="rgba(40,44,52,0.35)" strokeWidth={0.5} />
      ))}
      {[b.y + 1.4, b.y + b.h - 1.4].map((y) => (
        <Rect key={y} x={b.x + b.w - 6} y={y - 0.7} width={2.4} height={1.4} color="#1b1c20" />
      ))}
    </Group>
  );
}

/** The real object inside a fixture's rect. */
function RectArt({ s }: { s: RectShape }) {
  const b = { x: s.x, y: s.y, w: s.w, h: s.h };
  switch (s.obj) {
    case 'shell':
      return s.floor === 'grass' ? <Grass b={b} /> : <Room b={b} wall={4} floor={s.floor === 'concrete' ? 'concrete' : s.floor === 'wood' ? 'wood' : 'carpet'} />;
    case 'room':
    case 'booth':
      return <InnerRoom b={b} kind={s.obj} />;
    case 'console':
      return <Console b={b} label={false} />;
    case 'desk':
      return <Desk b={b} />;
    case 'speaker':
    case 'flown':
      return <Speaker b={s.obj === 'flown' ? { x: b.x + 4, y: b.y + 2, w: b.w - 8, h: b.h - 4 } : b} />;
    case 'rack':
      return <RoadCase b={b} black plate={false} />;
    case 'hp':
      return (
        <Group>
          <Panel b={b} light />
          {[0, 1, 2].map((i) => (
            <Circle key={i} cx={b.x + b.w / 2} cy={b.y + 5 + i * 4} r={1.2} color="#ffb347" />
          ))}
        </Group>
      );
    case 'stage':
      return (
        <Group>
          <StageDeck b={b} seam={b.w > 200 ? 44 : 30} lip={false} />
          {b.w < 200 ? (
            <Group>
              {/* the lectern, center front, with its gooseneck mic and reading light */}
              <Body x={b.x + b.w / 2 - 8} y={b.y + b.h - 17} w={16} h={10} r={1.2} ramp={WOOD} />
              <Rect x={b.x + b.w / 2 - 6} y={b.y + b.h - 15.5} width={12} height={4.5} color="rgba(0,0,0,0.25)" />
              <Path path={`M${b.x + b.w / 2 + 3} ${b.y + b.h - 15} q2 -3 0 -5`} style="stroke" strokeWidth={0.7} color="#c9ccd3" />
              <Circle cx={b.x + b.w / 2 + 3} cy={b.y + b.h - 20} r={0.9} color="#1b1c20" />
            </Group>
          ) : null}
        </Group>
      );
    case 'pit':
      return (
        <Group>
          <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
            <LinearGradient start={vec(0, b.y)} end={vec(0, b.y + b.h)} colors={['#000000', '#07080a', '#121318']} />
          </Rect>
          <Line p1={vec(b.x, b.y + b.h - 0.8)} p2={vec(b.x + b.w, b.y + b.h - 0.8)} color="#8d929c" strokeWidth={1.2} />
        </Group>
      );
    case 'stairs':
      return <Stairs b={b} />;
    case 'stand':
      return <SpeakerOnStandTop b={b} />;
    case 'wedge':
      return <Wedge b={b} />;
    case 'platform':
      return <Platform b={b} />;
    case 'lamp':
      return <Lamp b={b} />;
    case 'seats':
      return <Seats b={b} />;
    case 'aisle':
      return <AisleRunner b={b} />;
    case 'storage':
      return <Storage b={b} />;
    case 'rug':
      return <Rug b={b} />;
    case 'panel':
    case 'ebox':
      return <Panel b={b} />;
    case 'ramp':
      return <RampTop b={b} up="r" />;
    case 'protector':
      return <CableProtector b={b} along="h" />;
    case 'roofstage':
      return <RoofStage b={b} />;
    case 'foh':
      return <Foh b={b} />;
    case 'tower':
      return <Tower b={b} />;
    case 'distro':
      return <Distro b={b} />;
    case 'tent':
      return <Canopy b={b} peak />;
    case 'building':
      return <Building b={b} />;
    case 'rest':
      return <Rest b={b} />;
    case 'strip':
      return <Strip b={b} />;
    case 'couch':
      return <Couch b={b} />;
    case 'charger':
      return <Charger b={b} />;
    case 'laptop':
      return <Laptop b={b} />;
    case 'ceilspk':
      return <CeilingSpeaker b={b} />;
    case 'ladder':
      return <Ladder b={b} />;
    case 'stock':
      return <Stock b={b} />;
    case 'holding':
      return <Holding b={b} />;
    case 'cabinet':
      return <Cabinet b={b} />;
    case 'lane':
      return <Lane b={b} color={s.stroke} />;
    case 'trailer':
      return <TrailerTop b={b} />;
    case 'van':
      return <Van b={b} />;
    default:
      return null;
  }
}

/** Rooms and the floor carry their own walls; every other fixture keeps a
 *  fine outline in its KEY color (so the swatch matches what is drawn). */
const NO_OUTLINE = new Set(['shell', 'room', 'booth', 'stage', 'pit', 'seats', 'aisle', 'storage', 'rug']);
/** Zones (no object, or an object drawn smaller than its area) keep a tint. */
const ZONE_TINT = new Set(['platform', 'lane', 'holding', 'flown', 'rug']);

function RectView({ s }: { s: RectShape }) {
  const zone = !s.obj || ZONE_TINT.has(s.obj);
  const outline = s.key !== undefined || !s.obj || !NO_OUTLINE.has(s.obj);
  return (
    <Group>
      {zone ? <Rect x={s.x} y={s.y} width={s.w} height={s.h} color={s.fill} opacity={s.obj ? 0.55 : 0.75} /> : null}
      <RectArt s={s} />
      {outline && s.obj !== 'shell' ? (
        <Rect x={s.x + 0.5} y={s.y + 0.5} width={s.w - 1} height={s.h - 1} style="stroke" strokeWidth={s.dash || !s.obj ? 1.2 : 0.9} color={s.stroke}>
          {s.dash ? <DashPathEffect intervals={[4, 3]} /> : null}
        </Rect>
      ) : null}
    </Group>
  );
}

/* ── lines ───────────────────────────────────────────────────────────────── */

/** Where a cord's path (M, then H and V runs) ends. */
function cordEnd(d: string): { x: number; y: number } {
  const p = { x: 0, y: 0 };
  for (const m of d.matchAll(/([MHV])\s*([\d.]+)(?:\s+([\d.]+))?/g)) {
    if (m[1] === 'V') p.y = Number(m[2]);
    else p.x = Number(m[2]);
    if (m[1] === 'M') p.y = Number(m[3]);
  }
  return p;
}

function LineView({ s }: { s: LineShape }) {
  const e = ends(s.d);
  const plain = (
    <Path path={s.d} style="stroke" strokeWidth={s.width} color={s.color} strokeCap="butt">
      {s.dash ? <DashPathEffect intervals={[6, 4]} /> : null}
    </Path>
  );
  // A cord bends, so `ends` (one straight run only) cannot read it: draw it
  // from its own path, before the straight-line objects (art audit S-ART1-012).
  if (s.obj === 'cord') {
    const end = cordEnd(s.d);
    return (
      <Group>
        <Group transform={[{ translateX: 0.4 }, { translateY: 0.8 }]}>
          <Path path={s.d} style="stroke" strokeWidth={s.width + 1} color="rgba(0,0,0,0.5)" strokeJoin="round" />
        </Group>
        <Path path={s.d} style="stroke" strokeWidth={s.width + 0.6} color="#3a1a06" strokeJoin="round" />
        <Path path={s.d} style="stroke" strokeWidth={s.width} color={s.color} strokeJoin="round" />
        {/* the plug, where the cord ends */}
        <RoundedRect x={end.x - 2.2} y={end.y - 2.2} width={4.4} height={4.4} r={1} color="#1b1c20" />
        <RoundedRect x={end.x - 2.2} y={end.y - 2.2} width={4.4} height={4.4} r={1} style="stroke" strokeWidth={0.8} color={s.color} />
      </Group>
    );
  }
  if (!e || !s.obj) return plain;
  const vertical = e.x1 === e.x2;
  const len = vertical ? Math.abs(e.y2 - e.y1) : Math.abs(e.x2 - e.x1);
  const x0 = Math.min(e.x1, e.x2);
  const y0 = Math.min(e.y1, e.y2);
  switch (s.obj) {
    case 'exit': {
      // a door leaf set in the wall (push bar on the room side) with its lit EXIT sign
      const leftWall = vertical && e.x1 < 100;
      return <ExitDoor x={vertical ? (leftWall ? e.x1 : e.x1 - 4) : x0} y={vertical ? y0 : e.y1 - 4} len={len} thick={4} vertical={vertical} inside={leftWall ? 1 : -1} />;
    }
    case 'door': {
      // a door leaf in the KEY's color, its hinge and the swing arc into the room
      const leaf = vertical ? { x: e.x1 - 2, y: y0, w: 4, h: len } : { x: x0, y: e.y1 - 4, w: len, h: 4 };
      const arc = vertical ? `M${e.x1 + 2} ${y0} A${len} ${len} 0 0 1 ${e.x1 + 2 + len} ${y0 + len}` : `M${x0} ${e.y1 - 4} A${len} ${len} 0 0 1 ${x0 + len} ${e.y1 - 4 - len}`;
      return (
        <Group>
          <Path path={arc} style="stroke" strokeWidth={0.6} color={s.color} opacity={0.45}>
            <DashPathEffect intervals={[2, 2]} />
          </Path>
          <Rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h}>
            <LinearGradient start={vec(leaf.x, leaf.y)} end={vec(leaf.x + leaf.w, leaf.y + leaf.h)} colors={['#ffffff', s.color, s.color]} />
          </Rect>
          <Rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.7)" />
          <Circle cx={vertical ? e.x1 : x0 + 1.5} cy={vertical ? y0 + 1.5 : e.y1 - 2} r={1.1} color="#c9ccd2" />
        </Group>
      );
    }
    case 'channel': {
      // a cable channel: a covered tray with its ribbed lid; the KEY's dashed line along it
      const b = vertical ? { x: e.x1 - 3.5, y: y0, w: 7, h: len } : { x: x0, y: e.y1 - 3.5, w: len, h: 7 };
      let ribs = '';
      if (vertical) for (let y = b.y + 2; y < b.y + b.h; y += 2.2) ribs += `M${b.x + 1} ${f2(y)} L${b.x + b.w - 1} ${f2(y)} `;
      else for (let x = b.x + 2; x < b.x + b.w; x += 2.2) ribs += `M${f2(x)} ${b.y + 1} L${f2(x)} ${b.y + b.h - 1} `;
      return (
        <Group>
          <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.2} ramp={['#5a5f69', '#3b3f47', '#262930', '#1a1c21']} />
          <Path path={ribs} style="stroke" strokeWidth={0.35} color="rgba(0,0,0,0.5)" />
          <Path path={s.d} style="stroke" strokeWidth={1.4} color={s.color}>
            <DashPathEffect intervals={[6, 4]} />
          </Path>
        </Group>
      );
    }
    case 'lip':
      return (
        <Group>
          <Line p1={vec(e.x1, e.y1 + 2.5)} p2={vec(e.x2, e.y2 + 2.5)} color="rgba(0,0,0,0.6)" strokeWidth={3} />
          {plain}
          <Line p1={vec(e.x1, e.y1 - 0.8)} p2={vec(e.x2, e.y2 - 0.8)} color="rgba(255,226,180,0.7)" strokeWidth={0.5} />
        </Group>
      );
    case 'drape': {
      let folds = `M${e.x1} ${y0}`;
      for (let y = y0; y < y0 + len; y += 4) folds += ` Q${e.x1 + 3} ${y + 2} ${e.x1} ${y + 4}`;
      return (
        <Group>
          <Path path={folds} style="stroke" strokeWidth={2.6} color="#3a2e4a" />
          <Path path={folds} style="stroke" strokeWidth={1.2} color={s.color} opacity={0.8} />
        </Group>
      );
    }
    case 'queue': {
      const posts: ReactNode[] = [];
      for (let x = x0; x <= x0 + len + 0.1; x += 20) {
        posts.push(
          <Group key={x}>
            <Circle cx={x + 0.4} cy={e.y1 + 0.8} r={2.6} color="rgba(0,0,0,0.5)" />
            <Circle cx={x} cy={e.y1} r={2.4}>
              <RadialGradient c={vec(x - 0.8, e.y1 - 0.9)} r={3.4} colors={['#ffffff', '#b9bec7', '#5d626b']} />
            </Circle>
          </Group>,
        );
      }
      return (
        <Group>
          {plain}
          {posts}
        </Group>
      );
    }
    case 'dock': {
      // the dock edge: steel angle, the KEY's orange stripe, bumpers on the face
      const b = { x: e.x1 - 2.5, y: y0, w: 5, h: len };
      return (
        <Group>
          <Rect x={b.x + 3} y={b.y} width={6} height={b.h} color="rgba(0,0,0,0.6)">
            <BlurMask blur={2.5} style="normal" />
          </Rect>
          <Rect x={b.x} y={b.y} width={b.w} height={b.h} color="#16130a" />
          <Path path={s.d} style="stroke" strokeWidth={s.width + 1} color={s.color}>
            <DashPathEffect intervals={[5, 3.5]} />
          </Path>
          <Line p1={vec(b.x + b.w + 0.4, b.y)} p2={vec(b.x + b.w + 0.4, b.y + b.h)} color="#b6bbc4" strokeWidth={0.9} />
          {(s.bumpers ?? [0.15, 0.5, 0.85].map((t) => b.y + b.h * t)).map((y) => (
            <Group key={y}>
              <RoundedRect x={b.x + b.w + 0.6} y={y - 3} width={3} height={6} r={0.8} color="#121316" />
              <Screw x={b.x + b.w + 2.1} y={y} r={0.6} slot />
            </Group>
          ))}
        </Group>
      );
    }
    default:
      return plain;
  }
}

function ShapeView({ s }: { s: Shape }) {
  if (s.kind === 'rect') return <RectView s={s} />;
  if (s.kind === 'line') return <LineView s={s} />;
  return (
    <Group>
      <Line p1={vec(s.x1 + 0.6, s.y1 + 1.2)} p2={vec(s.x2 + 0.6, s.y2 + 1.2)} color="rgba(0,0,0,0.55)" strokeWidth={3} />
      <Line p1={vec(s.x1, s.y1)} p2={vec(s.x2, s.y2)} color={s.color} strokeWidth={2.4} strokeCap="round" />
      <Path path={arrowTip(s.x1, s.y1, s.x2, s.y2)} color={s.color} />
    </Group>
  );
}

const BADGE_LOOK: Readonly<Record<ObjectStatus, { bg: string; border: string; text: string }>> = {
  unseen: { bg: '#0d0e12', border: '#8a8d94', text: '#e6e6e6' },
  inspected: { bg: '#0d1a2b', border: '#7fd4ff', text: '#e6f4ff' },
  recorded: { bg: '#7fd4ff', border: '#d8f2ff', text: '#0b0c10' },
};

/** The plan's own marks, in the KEY too (a symbol drawing carries its key):
 *  the lettered object badge always, its two blue looks under it in the
 *  list's own status words (art audit S-ART1-009), and the "!" only where it
 *  is drawn (guided). */
const KEY_LETTER = 'Object, lettered as in the list (tap it to inspect)';
const KEY_INSPECTED = STATUS_WORDS.inspected;
const KEY_RECORDED = STATUS_WORDS.recorded;
const badgeSwatch = (st: ObjectStatus) => ({ kind: 'box' as const, fill: BADGE_LOOK[st].bg, stroke: BADGE_LOOK[st].border, text: 'A', textColor: BADGE_LOOK[st].text });
const KEY_MARKED = 'Marked hazard (guided practice only)';

export function InspectSceneFigure({
  env,
  objects,
  mode,
  statusOf,
  openId,
  onOpen,
  figureAnchor,
  keyAnchor,
}: {
  env: InspectEnvironment;
  /** The objects in list (letter) order. */
  objects: readonly InspectObject[];
  mode: InspectMode;
  statusOf: (id: string) => ObjectStatus;
  openId: string | undefined;
  onOpen: (id: string) => void;
  figureAnchor: `${string}.${string}`;
  keyAnchor: `${string}.${string}`;
}) {
  const scene = SCENES[env.id];
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor={figureAnchor}
      keyAnchor={keyAnchor}
      keyItems={[...env.figure.key, KEY_LETTER, KEY_INSPECTED, KEY_RECORDED, ...(mode === 'guided' ? [KEY_MARKED] : [])]}
      swatches={[
        ...keySwatches(env.id, env.figure.key.length),
        badgeSwatch('unseen'),
        badgeSwatch('inspected'),
        badgeSwatch('recorded'),
        ...(mode === 'guided' ? [{ kind: 'chip' as const, text: '!', color: '#ffc64d' }] : []),
      ]}
      a11yLabel={`${env.figure.caption} Objects are lettered on the plan; the list below names each one.`}
      draw={() => (
        <Group>
          {scene.shapes.map((s, i) => (
            <ShapeView key={i} s={s} />
          ))}
        </Group>
      )}
      overlay={(k) => {
        // Each badge point on screen, and its touch area. No two areas overlap
        // (spots.ts); the badge and its marker are placed from the badge point,
        // so they sit exactly where they always did.
        const pts = objects.map((o) => {
          const p = objectPoint(o.at);
          return { x: p.x * k, y: p.y * k };
        });
        const areas = spotRects(pts, { w: BOX.w * k, h: BOX.h * k });
        return (
          <>
            <FigWords>
              <FigLabels labels={scene.labels} k={k} />
            </FigWords>
            {objects.map((o, i) => {
              const a = areas[i];
              const cx = pts[i].x - a.left;
              const cy = pts[i].y - a.top;
              const st = statusOf(o.id);
              const look = BADGE_LOOK[st];
              const open = o.id === openId;
              const letter = objectLetter(i);
              const marked = markerShown(mode, o);
              return (
                <Pressable
                  key={o.id}
                  onPress={() => onOpen(o.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: open }}
                  accessibilityLabel={objectA11yLabel(mode, o, letter, st)}
                  style={{ position: 'absolute', left: a.left, top: a.top, width: a.width, height: a.height }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      left: cx - BADGE / 2,
                      top: cy - BADGE / 2,
                      width: BADGE,
                      height: BADGE,
                      borderRadius: 6,
                      borderWidth: open ? 2.5 : 1.5,
                      borderColor: open ? '#ffc64d' : look.border,
                      backgroundColor: look.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text allowFontScaling={false} style={{ color: look.text, fontFamily: fonts.oswaldSemiBold, fontSize: figFont(12, k), lineHeight: figFont(12, k) * 1.15 }}>{letter}</Text>
                  </View>
                  {marked ? (
                    <View
                      style={{
                        position: 'absolute',
                        left: cx + SPOT / 2 - MARK_INSET - MARK,
                        top: cy - SPOT / 2 + MARK_INSET,
                        width: MARK,
                        height: MARK,
                        transform: [{ rotate: '45deg' }],
                        backgroundColor: '#ffc64d',
                        borderWidth: 1,
                        borderColor: '#1b1c20',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text allowFontScaling={false} style={{ transform: [{ rotate: '-45deg' }], color: '#1b1c20', fontFamily: fonts.oswaldSemiBold, fontSize: 10, lineHeight: 12 }}>!</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </>
        );
      }}
    />
  );
}
