/**
 * Lesson 2 drawing — HOW IT LOOKS (charter §2 layer 3): the connector faces,
 * the Class II mark and the DC supply rating label, drawn in Skia from
 * geometry.ts; the words are Text over the canvas; the KEY (the lesson's own
 * figure.key) sits in the same frame. Static: nothing moves.
 */
import { Circle, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { INK } from '../figureKey/types';
import { BOX, CLASS2, DCLABEL, IEC, KEY_SWATCHES, LABELS, LOCK, NEMA, PANELS, arcPath, polarityC } from './geometry';

function Blade({ cx, cy, len, thick }: { cx: number; cy: number; len: number; thick: number }) {
  return (
    <RoundedRect x={cx - thick / 2} y={cy - len / 2} width={thick} height={len} r={0.8}>
      <LinearGradient start={vec(cx - thick / 2, 0)} end={vec(cx + thick / 2, 0)} colors={['#f3dc92', '#a8893f']} />
    </RoundedRect>
  );
}

function Drawing() {
  const s = DCLABEL.sym;
  const lockTip = (LOCK.pe.tipAt * Math.PI) / 180;
  const tx = LOCK.cx + LOCK.rSlot * Math.cos(lockTip);
  const ty = LOCK.cy + LOCK.rSlot * Math.sin(lockTip);
  return (
    <Group>
      {PANELS.map((p) => (
        <RoundedRect key={p.id} x={p.x} y={p.y} width={p.w} height={p.h} r={8} color={INK.panel} />
      ))}
      {PANELS.map((p) => (
        <RoundedRect key={`${p.id}-edge`} x={p.x + 0.5} y={p.y + 0.5} width={p.w - 1} height={p.h - 1} r={8} style="stroke" strokeWidth={1} color={INK.panelEdge} />
      ))}

      {/* NEMA 5-15 plug face */}
      <RoundedRect x={NEMA.body.x} y={NEMA.body.y} width={NEMA.body.w} height={NEMA.body.h} r={NEMA.body.r}>
        <LinearGradient start={vec(NEMA.body.x, NEMA.body.y)} end={vec(NEMA.body.x + 30, NEMA.body.y + NEMA.body.h)} colors={['#3a3d44', '#17181c']} />
      </RoundedRect>
      <RoundedRect x={NEMA.body.x + 0.5} y={NEMA.body.y + 0.5} width={NEMA.body.w - 1} height={NEMA.body.h - 1} r={NEMA.body.r} style="stroke" strokeWidth={1} color="#5a5e68" />
      <Blade {...NEMA.bladeL} />
      <Blade {...NEMA.bladeN} />
      <Circle cx={NEMA.ground.cx} cy={NEMA.ground.cy} r={NEMA.ground.r}>
        <LinearGradient start={vec(NEMA.ground.cx - 5, NEMA.ground.cy - 5)} end={vec(NEMA.ground.cx + 5, NEMA.ground.cy + 5)} colors={['#f3dc92', '#a8893f']} />
      </Circle>

      {/* IEC C14 inlet face */}
      <RoundedRect x={IEC.bezel.x} y={IEC.bezel.y} width={IEC.bezel.w} height={IEC.bezel.h} r={IEC.bezel.r} color="#26282e" />
      <Path path={IEC.outline} color="#0b0c0f" />
      <Path path={IEC.outline} style="stroke" strokeWidth={1.2} color="#6a6e78" />
      {[IEC.pe, IEC.pinA, IEC.pinB].map((pin, i) => (
        <Blade key={i} cx={pin.cx} cy={(pin.y0 + pin.y1) / 2} len={pin.y1 - pin.y0} thick={IEC.thick} />
      ))}

      {/* Locking connector face */}
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rOuter}>
        <LinearGradient start={vec(LOCK.cx - 30, LOCK.cy - 30)} end={vec(LOCK.cx + 30, LOCK.cy + 30)} colors={['#3a3d44', '#15161a']} />
      </Circle>
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rFace} color="#0b0c0f" />
      <Circle cx={LOCK.cx} cy={LOCK.cy} r={LOCK.rFace} style="stroke" strokeWidth={1} color="#5a5e68" />
      {[LOCK.pe, LOCK.a, LOCK.b].map((b, i) => (
        <Path key={i} path={arcPath(LOCK.cx, LOCK.cy, LOCK.rSlot, b.from, b.to)} style="stroke" strokeWidth={3.6} strokeCap="round" color={INK.metal} />
      ))}
      {/* the bent tip of the PE blade */}
      <Line p1={vec(tx, ty)} p2={vec(tx - 4.6 * Math.cos(lockTip), ty - 4.6 * Math.sin(lockTip))} color={INK.metal} strokeWidth={3.6} strokeCap="round" />

      {/* Class II mark */}
      <Rect x={CLASS2.outer.x} y={CLASS2.outer.y} width={CLASS2.outer.s} height={CLASS2.outer.s} style="stroke" strokeWidth={2.6} color="#f0f0f0" />
      <Rect x={CLASS2.inner.x} y={CLASS2.inner.y} width={CLASS2.inner.s} height={CLASS2.inner.s} style="stroke" strokeWidth={2.6} color="#f0f0f0" />

      {/* DC supply label sticker */}
      <RoundedRect x={DCLABEL.plate.x} y={DCLABEL.plate.y} width={DCLABEL.plate.w} height={DCLABEL.plate.h} r={DCLABEL.plate.r} color="#e9e6dc" />
      <Line p1={vec(DCLABEL.plate.x + 8, 228)} p2={vec(DCLABEL.plate.x + DCLABEL.plate.w - 8, 228)} color="#b9b4a7" strokeWidth={0.8} />
      <Line p1={vec(s.minusX, s.cy)} p2={vec(s.cx - s.rC, s.cy)} color="#1b1c20" strokeWidth={1.6} />
      <Path path={polarityC(s.cx, s.cy, s.rC)} style="stroke" strokeWidth={1.9} color="#1b1c20" />
      <Circle cx={s.cx} cy={s.cy} r={s.rDot} color="#1b1c20" />
      <Line p1={vec(s.cx, s.cy)} p2={vec(s.plusX, s.cy)} color="#1b1c20" strokeWidth={1.6} />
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
      overlay={(k) => <FigLabels labels={LABELS} k={k} />}
    />
  );
}
