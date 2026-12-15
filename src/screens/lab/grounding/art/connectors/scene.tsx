/**
 * Lesson 2 drawing — HOW IT LOOKS (charter §2 layer 3): the connector faces,
 * the Class II mark and the DC supply rating label, drawn in Skia from
 * geometry.ts; the words are Text over the canvas; the KEY (the lesson's own
 * figure.key) sits in the same frame. Static: nothing moves.
 */
import { BlurMask, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { FigWords } from '../figureKey/figWords';
import { INK } from '../figureKey/types';
import { MAT, Plate, Screw, Shadow, mkP } from '../sharedB/finish';
import { BOX, CLASS2, DCLABEL, IEC, KEY_SWATCHES, LABELS, LOCK, NEMA, PANELS, arcPath, polarityC } from './geometry';

/** A flat blade seen end-on (its cross-section): brass, lit from the upper
 *  left, a bevelled rim, and the short shadow it casts on the face. */
function Blade({ cx, cy, len, thick }: { cx: number; cy: number; len: number; thick: number }) {
  const x = cx - thick / 2;
  const y = cy - len / 2;
  return (
    <Group>
      <RoundedRect x={x + 0.9} y={y + 1.3} width={thick} height={len} r={0.8} color="rgba(0,0,0,0.7)">
        <BlurMask blur={0.9} style="normal" />
      </RoundedRect>
      <RoundedRect x={x} y={y} width={thick} height={len} r={0.8}>
        <LinearGradient start={vec(x, y)} end={vec(x + thick, y + len * 0.4)} colors={[...MAT.brass]} />
      </RoundedRect>
      <RoundedRect x={x + 0.7} y={y + 0.7} width={thick - 1.4} height={len - 1.4} r={0.4} style="stroke" strokeWidth={0.35} color="rgba(255,248,220,0.55)" />
      <RoundedRect x={x} y={y} width={thick} height={len} r={0.8} style="stroke" strokeWidth={0.5} color="#4a3510" />
    </Group>
  );
}

/** A round pin seen end-on: a turned brass end with a chamfer ring. */
function RoundPin({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <Group>
      <Circle cx={cx + 0.9} cy={cy + 1.3} r={r} color="rgba(0,0,0,0.7)">
        <BlurMask blur={1} style="normal" />
      </Circle>
      <Circle cx={cx} cy={cy} r={r}>
        <RadialGradient c={vec(cx - r * 0.35, cy - r * 0.4)} r={r * 1.5} colors={['#fff4cf', '#e2bd62', '#9a7228']} />
      </Circle>
      <Circle cx={cx} cy={cy} r={r * 0.66} style="stroke" strokeWidth={0.45} color="rgba(90,64,16,0.7)" />
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={0.5} color="#4a3510" />
    </Group>
  );
}

/** A curved locking blade seen end-on: a brass arc with a dark rim and a
 *  lit inner edge. */
function ArcBlade({ d }: { d: string }) {
  const p = mkP(d);
  return (
    <Group>
      <Group transform={[{ translateX: 0.9 }, { translateY: 1.3 }]}>
        <Path path={p} style="stroke" strokeWidth={3.8} strokeCap="round" color="rgba(0,0,0,0.7)">
          <BlurMask blur={0.9} style="normal" />
        </Path>
      </Group>
      <Path path={p} style="stroke" strokeWidth={4.2} strokeCap="round" color="#4a3510" />
      <Path path={p} style="stroke" strokeWidth={3.3} strokeCap="round" color="#d9b45a" />
      <Group transform={[{ translateX: -0.45 }, { translateY: -0.55 }]}>
        <Path path={p} style="stroke" strokeWidth={1} strokeCap="round" color="rgba(255,244,205,0.8)" />
      </Group>
    </Group>
  );
}

function Drawing() {
  const s = DCLABEL.sym;
  const lockTip = (LOCK.pe.tipAt * Math.PI) / 180;
  const tx = LOCK.cx + LOCK.rSlot * Math.cos(lockTip);
  const ty = LOCK.cy + LOCK.rSlot * Math.sin(lockTip);
  const nb = NEMA.body;
  const ib = IEC.bezel;
  const pl = DCLABEL.plate;
  // The locking collar's knurl: short ribs around its rim.
  const knurl = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const r0 = LOCK.rOuter - 2.6;
    const r1 = LOCK.rOuter - 0.4;
    return `M${(LOCK.cx + r0 * Math.cos(a)).toFixed(2)} ${(LOCK.cy + r0 * Math.sin(a)).toFixed(2)} L${(LOCK.cx + r1 * Math.cos(a)).toFixed(2)} ${(LOCK.cy + r1 * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return (
    <Group>
      {PANELS.map((p) => (
        <Plate key={p.id} x={p.x} y={p.y} w={p.w} h={p.h} fill={INK.panel} edge={INK.panelEdge} />
      ))}

      {/* NEMA 5-15 plug, mating face: the molded body, a raised face, the blades and ground pin end-on */}
      <Shadow x={nb.x} y={nb.y} w={nb.w} h={nb.h} r={nb.r} blur={4} dx={2} dy={3} opacity={0.7} />
      <RoundedRect x={nb.x} y={nb.y} width={nb.w} height={nb.h} r={nb.r}>
        <LinearGradient start={vec(nb.x, nb.y)} end={vec(nb.x + 30, nb.y + nb.h)} colors={['#4a4d55', '#2a2c32', '#17181c']} />
      </RoundedRect>
      <RoundedRect x={nb.x + 3.5} y={nb.y + 3.5} width={nb.w - 7} height={nb.h - 7} r={nb.r - 3}>
        <RadialGradient c={vec(nb.x + nb.w * 0.35, nb.y + nb.h * 0.3)} r={nb.h * 0.8} colors={['#3a3d44', '#24262b', '#1a1b1f']} />
      </RoundedRect>
      <RoundedRect x={nb.x + 3.5} y={nb.y + 3.5} width={nb.w - 7} height={nb.h - 7} r={nb.r - 3} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.6)" />
      <RoundedRect x={nb.x + 0.6} y={nb.y + 0.6} width={nb.w - 1.2} height={nb.h - 1.2} r={nb.r} style="stroke" strokeWidth={0.8} color="rgba(255,255,255,0.18)" />
      <RoundedRect x={nb.x} y={nb.y} width={nb.w} height={nb.h} r={nb.r} style="stroke" strokeWidth={0.9} color="#060708" />
      <Blade {...NEMA.bladeL} />
      <Blade {...NEMA.bladeN} />
      <RoundPin cx={NEMA.ground.cx} cy={NEMA.ground.cy} r={NEMA.ground.r} />

      {/* IEC C14 inlet face: a snap-in flange, the keyed cavity with its inner wall in shadow, three flat pins */}
      <Shadow x={ib.x} y={ib.y} w={ib.w} h={ib.h} r={ib.r} blur={3.5} dx={1.6} dy={2.6} opacity={0.65} />
      <RoundedRect x={ib.x} y={ib.y} width={ib.w} height={ib.h} r={ib.r}>
        <LinearGradient start={vec(ib.x, ib.y)} end={vec(ib.x + 24, ib.y + ib.h)} colors={['#3e4148', '#26282e', '#18191d']} />
      </RoundedRect>
      <RoundedRect x={ib.x + 0.6} y={ib.y + 0.6} width={ib.w - 1.2} height={ib.h - 1.2} r={ib.r} style="stroke" strokeWidth={0.7} color="rgba(255,255,255,0.16)" />
      <RoundedRect x={ib.x} y={ib.y} width={ib.w} height={ib.h} r={ib.r} style="stroke" strokeWidth={0.8} color="#060708" />
      <Path path={mkP(IEC.outline)}>
        <LinearGradient start={vec(0, 56)} end={vec(0, 102)} colors={['#000000', '#0b0c0f', '#101216']} />
      </Path>
      {/* the cavity's top wall is in shadow; its bottom lip catches the light */}
      <Path path={mkP('M153 57.5 L207 57.5')} style="stroke" strokeWidth={2.4} color="rgba(0,0,0,0.85)" />
      <Path path={mkP('M162 101.2 L198 101.2 L207.2 92')} style="stroke" strokeWidth={0.7} color="rgba(255,255,255,0.28)" />
      <Path path={mkP(IEC.outline)} style="stroke" strokeWidth={1.1} color="#6a6e78" />
      {[IEC.pe, IEC.pinA, IEC.pinB].map((pin, i) => (
        <Blade key={i} cx={pin.cx} cy={(pin.y0 + pin.y1) / 2} len={pin.y1 - pin.y0} thick={IEC.thick} />
      ))}

      {/* Locking connector face: a knurled collar, the recessed insulating face, three curved blades */}
      <Circle cx={LOCK.cx + 2} cy={LOCK.cy + 3} r={LOCK.rOuter} color="rgba(0,0,0,0.6)">
        <BlurMask blur={4} style="normal" />
      </Circle>
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rOuter}>
        <LinearGradient start={vec(LOCK.cx - 30, LOCK.cy - 30)} end={vec(LOCK.cx + 30, LOCK.cy + 30)} colors={['#4a4d55', '#2a2c32', '#141519']} />
      </Circle>
      <Path path={mkP(knurl)} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.55)" />
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rOuter - 0.5} style="stroke" strokeWidth={0.8} color="rgba(255,255,255,0.16)" />
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rFace + 1.4} color="#0d0e11" />
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rFace}>
        <RadialGradient c={vec(LOCK.cx + 4, LOCK.cy + 6)} r={LOCK.rFace * 1.2} colors={['#1e2025', '#121317', '#0a0b0d']} />
      </Circle>
      <Path path={mkP(arcPath(LOCK.cx, LOCK.cy, LOCK.rFace + 0.6, 20, 160))} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.2)" />
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rFace} style="stroke" strokeWidth={0.9} color="#5a5e68" />
      {[LOCK.pe, LOCK.a, LOCK.b].map((b, i) => (
        <ArcBlade key={i} d={arcPath(LOCK.cx, LOCK.cy, LOCK.rSlot, b.from, b.to)} />
      ))}
      {/* the bent tip of the PE blade */}
      <ArcBlade d={`M${tx.toFixed(2)} ${ty.toFixed(2)} L${(tx - 4.6 * Math.cos(lockTip)).toFixed(2)} ${(ty - 4.6 * Math.sin(lockTip)).toFixed(2)}`} />

      {/* Class II mark, molded into a device's plastic case: raised squares with a soft shadow */}
      <RoundedRect x={CLASS2.outer.x - 12} y={CLASS2.outer.y - 12} width={CLASS2.outer.s + 24} height={CLASS2.outer.s + 24} r={6}>
        <LinearGradient start={vec(0, CLASS2.outer.y - 12)} end={vec(0, CLASS2.outer.y + CLASS2.outer.s + 12)} colors={['#2a2c32', '#1d1f24']} />
      </RoundedRect>
      <RoundedRect x={CLASS2.outer.x - 12} y={CLASS2.outer.y - 12} width={CLASS2.outer.s + 24} height={CLASS2.outer.s + 24} r={6} style="stroke" strokeWidth={0.7} color="rgba(255,255,255,0.1)" />
      <Group transform={[{ translateX: 0.9 }, { translateY: 1.2 }]}>
        <Rect x={CLASS2.outer.x} y={CLASS2.outer.y} width={CLASS2.outer.s} height={CLASS2.outer.s} style="stroke" strokeWidth={2.6} color="rgba(0,0,0,0.75)" />
        <Rect x={CLASS2.inner.x} y={CLASS2.inner.y} width={CLASS2.inner.s} height={CLASS2.inner.s} style="stroke" strokeWidth={2.6} color="rgba(0,0,0,0.75)" />
      </Group>
      <Rect x={CLASS2.outer.x} y={CLASS2.outer.y} width={CLASS2.outer.s} height={CLASS2.outer.s} style="stroke" strokeWidth={2.6} color="#f0f0f0" />
      <Rect x={CLASS2.inner.x} y={CLASS2.inner.y} width={CLASS2.inner.s} height={CLASS2.inner.s} style="stroke" strokeWidth={2.6} color="#f0f0f0" />

      {/* DC supply label: a printed sticker, its border rule, a soft lift at one corner */}
      <Shadow x={pl.x} y={pl.y} w={pl.w} h={pl.h} r={pl.r} blur={3} dx={1.2} dy={2.2} opacity={0.6} />
      <RoundedRect x={pl.x} y={pl.y} width={pl.w} height={pl.h} r={pl.r}>
        <LinearGradient start={vec(pl.x, pl.y)} end={vec(pl.x + pl.w * 0.3, pl.y + pl.h)} colors={['#f6f3ea', '#e9e6dc', '#d9d5c9']} />
      </RoundedRect>
      <RoundedRect x={pl.x + 3} y={pl.y + 3} width={pl.w - 6} height={pl.h - 6} r={2} style="stroke" strokeWidth={0.7} color="#5a5850" />
      <Path path={mkP(`M${pl.x + pl.w - 14} ${pl.y + pl.h} L${pl.x + pl.w} ${pl.y + pl.h - 12} L${pl.x + pl.w} ${pl.y + pl.h - pl.r} Q${pl.x + pl.w} ${pl.y + pl.h} ${pl.x + pl.w - pl.r} ${pl.y + pl.h} Z`)}>
        <LinearGradient start={vec(pl.x + pl.w - 14, pl.y + pl.h)} end={vec(pl.x + pl.w, pl.y + pl.h - 12)} colors={['#c9c4b6', '#fbf9f3']} />
      </Path>
      <Line p1={vec(pl.x + 8, 228)} p2={vec(pl.x + pl.w - 8, 228)} color="#9a958a" strokeWidth={0.8} />
      <Line p1={vec(s.minusX, s.cy)} p2={vec(s.cx - s.rC, s.cy)} color="#1b1c20" strokeWidth={1.6} />
      <Path path={mkP(polarityC(s.cx, s.cy, s.rC))} style="stroke" strokeWidth={1.9} color="#1b1c20" />
      <Circle cx={s.cx} cy={s.cy} r={s.rDot} color="#1b1c20" />
      <Line p1={vec(s.cx, s.cy)} p2={vec(s.plusX, s.cy)} color="#1b1c20" strokeWidth={1.6} />
      {/* the sticker sits on the supply's case: two case screws beside it */}
      <Screw x={pl.x - 4} y={pl.y + pl.h - 6} r={1.9} />
      <Screw x={pl.x + pl.w + 4} y={pl.y + 6} r={1.9} angle={1} />
    </Group>
  );
}

export function ConnectorsFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ge.02.connectors"
      keyAnchor="ge.02.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      overlay={(k) => (
        // One spoken description per drawing (owner answer F1): the words over it are hidden from a screen reader.
        <FigWords>
          <FigLabels labels={LABELS} k={k} />
        </FigWords>
      )}
    />
  );
}
