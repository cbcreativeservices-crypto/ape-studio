/**
 * Lesson 5 drawing — HOW IT LOOKS: the three protection devices, the
 * conceptual L / N / PE path with its leakage path, and the inspection strip
 * with the three verdicts. Skia from geometry.ts, words as Text over it, the
 * KEY (the lesson's figure.key) in the same frame. Static.
 */
import { Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { INK } from '../figureKey/types';
import { BOX, BREAKER, CORD, FUSE, GFCI, KEY_SWATCHES, LABELS, PANELS, PATH, SPD, VERDICTS, VERDICT_H, VERDICT_Y, arrowHead, spikeWave } from './geometry';

function Drawing() {
  const wave = spikeWave();
  const P = PATH;
  return (
    <Group>
      {PANELS.map((p) => (
        <Group key={p.id}>
          <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={8} color={INK.panel} />
          <RoundedRect x={p.x + 0.5} y={p.y + 0.5} width={p.w - 1} height={p.h - 1} r={8} style="stroke" strokeWidth={1} color={INK.panelEdge} />
        </Group>
      ))}

      {/* breaker module + cartridge fuse */}
      <RoundedRect x={BREAKER.x} y={BREAKER.y} width={BREAKER.w} height={BREAKER.h} r={3}>
        <LinearGradient start={vec(BREAKER.x, BREAKER.y)} end={vec(BREAKER.x + BREAKER.w, BREAKER.y + BREAKER.h)} colors={['#e2e3e6', '#a9acb3']} />
      </RoundedRect>
      <RoundedRect x={BREAKER.lever.x} y={BREAKER.lever.y} width={BREAKER.lever.w} height={BREAKER.lever.h} r={2} color="#2a2c31" />
      <RoundedRect x={BREAKER.lever.x + 1.5} y={BREAKER.lever.y + 1.5} width={BREAKER.lever.w - 3} height={6} r={1.5} color="#4a4d55" />
      <RoundedRect x={FUSE.x} y={FUSE.y} width={FUSE.w} height={FUSE.h} r={FUSE.h / 2} color="#2d3442" />
      <Line p1={vec(FUSE.x + FUSE.cap, FUSE.y + FUSE.h / 2)} p2={vec(FUSE.x + FUSE.w - FUSE.cap, FUSE.y + FUSE.h / 2)} color="#c9ccd2" strokeWidth={0.9} />
      <Rect x={FUSE.x} y={FUSE.y + 1} width={FUSE.cap} height={FUSE.h - 2} color="#cfd2d8" />
      <Rect x={FUSE.x + FUSE.w - FUSE.cap} y={FUSE.y + 1} width={FUSE.cap} height={FUSE.h - 2} color="#cfd2d8" />

      {/* GFCI / RCD module */}
      <RoundedRect x={GFCI.x} y={GFCI.y} width={GFCI.w} height={GFCI.h} r={4}>
        <LinearGradient start={vec(GFCI.x, GFCI.y)} end={vec(GFCI.x + GFCI.w, GFCI.y + GFCI.h)} colors={['#e2e3e6', '#a9acb3']} />
      </RoundedRect>
      <RoundedRect x={GFCI.test.x} y={GFCI.test.y} width={GFCI.test.w} height={GFCI.test.h} r={3} color="#b23a30" />
      <RoundedRect x={GFCI.reset.x} y={GFCI.reset.y} width={GFCI.reset.w} height={GFCI.reset.h} r={3} color="#3a3d44" />

      {/* surge device: the spike and what the device lets through */}
      <RoundedRect x={SPD.x} y={SPD.y} width={SPD.w} height={SPD.h} r={4} color="#07090b" />
      <Line p1={vec(SPD.x + 3, SPD.clampY)} p2={vec(SPD.x + SPD.w - 3, SPD.clampY)} color="#8a8f99" strokeWidth={0.9}>
        <DashPathEffect intervals={[3, 2.5]} />
      </Line>
      <Path path={wave.spike} style="stroke" strokeWidth={1.3} color="rgba(255,107,94,0.75)">
        <DashPathEffect intervals={[2.5, 2]} />
      </Path>
      <Path path={wave.base} style="stroke" strokeWidth={1.6} color={INK.L} />
      <Path path={wave.clipped} style="stroke" strokeWidth={1.6} color={INK.L} />

      {/* the conceptual path */}
      <RoundedRect x={P.source.x} y={P.source.y} width={P.source.w} height={P.source.h} r={4} color="#1b1d22" />
      <RoundedRect x={P.source.x + 0.5} y={P.source.y + 0.5} width={P.source.w - 1} height={P.source.h - 1} r={4} style="stroke" strokeWidth={1} color="#5a5e68" />
      <RoundedRect x={P.load.x} y={P.load.y} width={P.load.w} height={P.load.h} r={4}>
        <LinearGradient start={vec(P.load.x, P.load.y)} end={vec(P.load.x + P.load.w, P.load.y + P.load.h)} colors={['#4a4e57', '#24272d']} />
      </RoundedRect>
      <RoundedRect x={P.load.x + 0.5} y={P.load.y + 0.5} width={P.load.w - 1} height={P.load.h - 1} r={4} style="stroke" strokeWidth={1} color="#9a9faa" />

      {/* L out, N back */}
      <Line p1={vec(P.source.x + P.source.w, P.lY)} p2={vec(P.load.x, P.lY)} color={INK.L} strokeWidth={3} />
      <Path path={arrowHead(262, P.lY, 1)} color={INK.L} />
      <Line p1={vec(P.load.x, P.nY)} p2={vec(P.source.x + P.source.w, P.nY)} color={INK.N} strokeWidth={3} />
      <Path path={arrowHead(240, P.nY, -1)} color={INK.N} />
      {/* breaker on L */}
      <RoundedRect x={P.breakerOnL.x} y={P.breakerOnL.y} width={P.breakerOnL.w} height={P.breakerOnL.h} r={2} color="#c9cbd0" />
      <Rect x={P.breakerOnL.x + 8} y={P.breakerOnL.y + 3} width={4} height={6} color="#2a2c31" />
      {/* the GFCI/RCD's sensor around L and N */}
      <Path
        path={`M${P.sensor.cx} ${P.sensor.cy - P.sensor.ry} A${P.sensor.rx} ${P.sensor.ry} 0 1 1 ${P.sensor.cx} ${P.sensor.cy + P.sensor.ry} A${P.sensor.rx} ${P.sensor.ry} 0 1 1 ${P.sensor.cx} ${P.sensor.cy - P.sensor.ry}`}
        style="stroke"
        strokeWidth={2.2}
        color="#d8d9dc"
      />
      {/* PE: chassis back to the source */}
      <Path path={`M${P.load.x + 24} ${P.load.y + P.load.h} V${P.peY} H${P.source.x + 23} V${P.source.y + P.source.h}`} style="stroke" strokeWidth={3} color={INK.PE} />
      <Path path={arrowHead(160, P.peY, -1)} color={INK.PE} />
      {/* leakage: back by some other way than N */}
      <Path path={`M${P.load.x + 40} ${P.load.y + P.load.h} V${P.leakY} H${P.source.x + 8} V${P.source.y + P.source.h}`} style="stroke" strokeWidth={2.2} color={INK.stop}>
        <DashPathEffect intervals={[6, 4]} />
      </Path>

      {/* inspection strip: plug, jacket, connector, tag */}
      {CORD.pins.map((p, i) => (
        <Rect key={i} x={p.x} y={p.y} width={10} height={3} color={INK.metal} />
      ))}
      <RoundedRect x={CORD.plug.x} y={CORD.plug.y} width={CORD.plug.w} height={CORD.plug.h} r={3}>
        <LinearGradient start={vec(CORD.plug.x, CORD.plug.y)} end={vec(CORD.plug.x, CORD.plug.y + CORD.plug.h)} colors={['#3f424a', '#1b1c20']} />
      </RoundedRect>
      <Line p1={vec(CORD.jacketX0, CORD.jacketY)} p2={vec(CORD.jacketX1, CORD.jacketY)} color="#2a2c31" strokeWidth={7} strokeCap="round" />
      <Line p1={vec(CORD.jacketX0, CORD.jacketY - 1.8)} p2={vec(CORD.jacketX1, CORD.jacketY - 1.8)} color="#4a4d55" strokeWidth={1.4} />
      <RoundedRect x={CORD.connector.x} y={CORD.connector.y} width={CORD.connector.w} height={CORD.connector.h} r={3}>
        <LinearGradient start={vec(CORD.connector.x, CORD.connector.y)} end={vec(CORD.connector.x, CORD.connector.y + CORD.connector.h)} colors={['#3f424a', '#1b1c20']} />
      </RoundedRect>
      <RoundedRect x={CORD.tag.x} y={CORD.tag.y} width={CORD.tag.w} height={CORD.tag.h} r={1.5} color="#e9e6dc" />
      {CORD.callouts.map((c) => (
        <Circle key={c.n} cx={c.cx} cy={c.cy} r={7} color={INK.title} />
      ))}
      {VERDICTS.map((v) => (
        <Group key={v.text}>
          <RoundedRect x={v.x} y={VERDICT_Y} width={v.w} height={VERDICT_H} r={4} color="#101216" />
          <RoundedRect x={v.x + 0.6} y={VERDICT_Y + 0.6} width={v.w - 1.2} height={VERDICT_H - 1.2} r={4} style="stroke" strokeWidth={1.3} color={v.color} />
        </Group>
      ))}
    </Group>
  );
}

export function ProtectionFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ge.05.protection"
      keyAnchor="ge.05.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      overlay={(k) => <FigLabels labels={LABELS} k={k} />}
    />
  );
}
