/**
 * Lesson 5 drawing — HOW IT LOOKS: the three protection devices, the
 * conceptual L / N / PE path with its leakage path, and the inspection strip
 * with the three verdicts. Skia from geometry.ts, words as Text over it, the
 * KEY (the lesson's figure.key) in the same frame. Static.
 */
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { FigWords } from '../figureKey/figWords';
import { INK } from '../figureKey/types';
import { Body, Jacket, JACKET, MAT, Plate, Recess, ScopeGlass, Screw, Shadow, mkP } from '../sharedB/finish';
import { BOX, BREAKER, CORD, FUSE, GFCI, KEY_SWATCHES, LABELS, PANELS, PATH, SPD, VERDICTS, VERDICT_H, VERDICT_Y, arrowHead, spikeWave } from './geometry';

/** A conductor run (L, N or PE) in its house ink: a dark rim, the ink and a
 *  fine sheen. */
function Run({ d, ink, w = 3 }: { d: string; ink: string; w?: number }) {
  const p = mkP(d);
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={w + 1.2} strokeJoin="round" color="#050506" />
      <Path path={p} style="stroke" strokeWidth={w} strokeJoin="round" color={ink} />
      <Group transform={[{ translateX: -0.2 }, { translateY: -w * 0.24 }]}>
        <Path path={p} style="stroke" strokeWidth={Math.max(0.4, w * 0.24)} strokeJoin="round" color="rgba(255,255,255,0.45)" />
      </Group>
    </Group>
  );
}

/** A raised push-button (TEST / RESET): a bevelled cap with a lit top. */
function PushButton({ x, y, w, h, ramp }: { x: number; y: number; w: number; h: number; ramp: string[] }) {
  return (
    <Group>
      <Recess x={x - 1.2} y={y - 1.2} w={w + 2.4} h={h + 2.4} r={4} fill="#1a1b1f" />
      <RoundedRect x={x} y={y} width={w} height={h} r={3}>
        <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={ramp} />
      </RoundedRect>
      <Line p1={vec(x + 3, y + 0.9)} p2={vec(x + w - 3, y + 0.9)} color="rgba(255,255,255,0.4)" strokeWidth={0.8} strokeCap="round" />
      <RoundedRect x={x} y={y} width={w} height={h} r={3} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.7)" />
    </Group>
  );
}

function Drawing() {
  const wave = spikeWave();
  const P = PATH;
  const B = BREAKER;
  const lv = B.lever;
  const s = P.sensor;
  // The GFCI / RCD sense coil: a toroid around L and N, its winding drawn as
  // short copper turns around the ring.
  const turns = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const c = Math.cos(a);
    const n = Math.sin(a);
    const x0 = s.cx + (s.rx - 2.2) * c;
    const y0 = s.cy + (s.ry - 2.2) * n;
    const x1 = s.cx + (s.rx + 2.2) * c;
    const y1 = s.cy + (s.ry + 2.2) * n;
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} L${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }).join(' ');
  const ring = `M${s.cx} ${s.cy - s.ry} A${s.rx} ${s.ry} 0 1 1 ${s.cx} ${s.cy + s.ry} A${s.rx} ${s.ry} 0 1 1 ${s.cx} ${s.cy - s.ry}`;
  return (
    <Group>
      {PANELS.map((p) => (
        <Plate key={p.id} x={p.x} y={p.y} w={p.w} h={p.h} fill={INK.panel} edge={INK.panelEdge} />
      ))}

      {/* breaker module (a DIN-rail breaker): terminal screws top and bottom, the lever in its window */}
      <Body x={B.x} y={B.y} w={B.w} h={B.h} r={3} ramp={MAT.lightPlastic} outline="#4a4d55" />
      <Recess x={B.x + 6} y={B.y + 3} w={B.w - 12} h={8} r={1.5} />
      <Screw x={B.x + B.w / 2} y={B.y + 7} r={2.6} />
      <Recess x={B.x + 6} y={B.y + B.h - 11} w={B.w - 12} h={8} r={1.5} />
      <Screw x={B.x + B.w / 2} y={B.y + B.h - 7} r={2.6} angle={1.1} />
      <Recess x={lv.x - 2} y={lv.y - 2} w={lv.w + 4} h={lv.h + 4} r={2.5} />
      <RoundedRect x={lv.x} y={lv.y} width={lv.w} height={lv.h} r={2}>
        <LinearGradient start={vec(lv.x, 0)} end={vec(lv.x + lv.w, 0)} colors={['#4a4d55', '#2a2c31', '#141518']} />
      </RoundedRect>
      <RoundedRect x={lv.x + 1.5} y={lv.y + 1.5} width={lv.w - 3} height={6} r={1.5}>
        <LinearGradient start={vec(0, lv.y)} end={vec(0, lv.y + 8)} colors={['#6b6f78', '#3a3d44']} />
      </RoundedRect>
      {/* cartridge fuse: a glass tube, its fine element, nickel end caps */}
      <Shadow x={FUSE.x} y={FUSE.y} w={FUSE.w} h={FUSE.h} r={FUSE.h / 2} blur={2} dx={1} dy={1.8} />
      <RoundedRect x={FUSE.x + FUSE.cap - 1} y={FUSE.y + 1.5} width={FUSE.w - 2 * FUSE.cap + 2} height={FUSE.h - 3} r={2}>
        <LinearGradient start={vec(0, FUSE.y)} end={vec(0, FUSE.y + FUSE.h)} colors={['rgba(220,232,245,0.55)', 'rgba(120,140,160,0.18)', 'rgba(60,70,84,0.35)']} />
      </RoundedRect>
      <Line p1={vec(FUSE.x + FUSE.cap, FUSE.y + FUSE.h / 2)} p2={vec(FUSE.x + FUSE.w - FUSE.cap, FUSE.y + FUSE.h / 2)} color="#d9dde5" strokeWidth={0.8} />
      <Line p1={vec(FUSE.x + FUSE.cap + 1, FUSE.y + 3.2)} p2={vec(FUSE.x + FUSE.w - FUSE.cap - 1, FUSE.y + 3.2)} color="rgba(255,255,255,0.75)" strokeWidth={0.8} strokeCap="round" />
      {[FUSE.x, FUSE.x + FUSE.w - FUSE.cap].map((x) => (
        <Group key={x}>
          <RoundedRect x={x} y={FUSE.y} width={FUSE.cap} height={FUSE.h} r={1.5}>
            <LinearGradient start={vec(0, FUSE.y)} end={vec(0, FUSE.y + FUSE.h)} colors={[...MAT.chrome]} />
          </RoundedRect>
          <RoundedRect x={x} y={FUSE.y} width={FUSE.cap} height={FUSE.h} r={1.5} style="stroke" strokeWidth={0.4} color="#2a2c31" />
        </Group>
      ))}

      {/* GFCI / RCD: a molded face with its TEST and RESET push-buttons */}
      <Body x={GFCI.x} y={GFCI.y} w={GFCI.w} h={GFCI.h} r={4} ramp={MAT.lightPlastic} outline="#4a4d55" />
      <PushButton {...GFCI.test} ramp={['#e2584c', '#b23a30', '#7f241c']} />
      <PushButton {...GFCI.reset} ramp={['#5a5d65', '#3a3d44', '#24262b']} />

      {/* surge device: the spike and what the device lets through, on a small screen */}
      <ScopeGlass x={SPD.x} y={SPD.y} w={SPD.w} h={SPD.h} r={4} divX={6} divY={4} bezel={2.4} />
      <Line p1={vec(SPD.x + 3, SPD.clampY)} p2={vec(SPD.x + SPD.w - 3, SPD.clampY)} color="#8a8f99" strokeWidth={0.9}>
        <DashPathEffect intervals={[3, 2.5]} />
      </Line>
      <Path path={mkP(wave.spike)} style="stroke" strokeWidth={1.3} color="rgba(255,107,94,0.75)">
        <DashPathEffect intervals={[2.5, 2]} />
      </Path>
      <Path path={mkP(wave.base)} style="stroke" strokeWidth={3.4} color={INK.L} opacity={0.3}>
        <BlurMask blur={1.6} style="normal" />
      </Path>
      <Path path={mkP(wave.base)} style="stroke" strokeWidth={1.6} color={INK.L} />
      <Path path={mkP(wave.clipped)} style="stroke" strokeWidth={1.6} color={INK.L} />

      {/* the conceptual path: a source cabinet and a metal-cased load */}
      <Body x={P.source.x} y={P.source.y} w={P.source.w} h={P.source.h} r={4} ramp={['#353a42', '#22262c', '#181a1f', '#121418']} />
      <Screw x={P.source.x + 4} y={P.source.y + 4} r={1.3} />
      <Screw x={P.source.x + P.source.w - 4} y={P.source.y + P.source.h - 4} r={1.3} />
      <Body x={P.load.x} y={P.load.y} w={P.load.w} h={P.load.h} r={4} ramp={['#6a707a', '#4a4f57', '#34383f', '#24272c']} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Recess key={i} x={P.load.x + 8 + i * 7} y={P.load.y + P.load.h - 16} w={1.6} h={10} r={0.8} />
      ))}
      <Screw x={P.load.x + 4} y={P.load.y + 4} r={1.3} />
      <Screw x={P.load.x + P.load.w - 4} y={P.load.y + 4} r={1.3} />

      {/* L out, N back */}
      <Run d={`M${P.source.x + P.source.w} ${P.lY} L${P.load.x} ${P.lY}`} ink={INK.L} />
      <Path path={mkP(arrowHead(262, P.lY, 1))} color={INK.L} />
      <Run d={`M${P.load.x} ${P.nY} L${P.source.x + P.source.w} ${P.nY}`} ink={INK.N} />
      <Path path={mkP(arrowHead(240, P.nY, -1))} color={INK.N} />
      {/* breaker on L: a small module, its lever */}
      <Body x={P.breakerOnL.x} y={P.breakerOnL.y} w={P.breakerOnL.w} h={P.breakerOnL.h} r={2} ramp={MAT.lightPlastic} outline="#4a4d55" />
      <Rect x={P.breakerOnL.x + 8} y={P.breakerOnL.y + 3} width={4} height={6} color="#2a2c31" />
      {/* the GFCI/RCD's sense coil (a toroid) around L and N */}
      <Path path={mkP(ring)} style="stroke" strokeWidth={4.6} color="#202227" />
      <Path path={mkP(ring)} style="stroke" strokeWidth={3.4} color="#6b6f78" />
      <Path path={mkP(turns)} style="stroke" strokeWidth={0.9} strokeCap="round" color="#c9894a" />
      <Group transform={[{ translateX: -0.4 }, { translateY: -0.6 }]}>
        <Path path={mkP(ring)} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.35)" />
      </Group>
      {/* PE: chassis back to the source */}
      <Run d={`M${P.load.x + 24} ${P.load.y + P.load.h} V${P.peY} H${P.source.x + 23} V${P.source.y + P.source.h}`} ink={INK.PE} />
      {/* no arrow on PE: it carries no current in this no-fault picture (Lesson 4 draws none there; audit pass 2, G2-033) */}
      {/* leakage: back by some other way than N */}
      <Path path={mkP(`M${P.load.x + 40} ${P.load.y + P.load.h} V${P.leakY} H${P.source.x + 8} V${P.source.y + P.source.h}`)} style="stroke" strokeWidth={2.2} color={INK.stop}>
        <DashPathEffect intervals={[6, 4]} />
      </Path>

      {/* inspection strip: plug, jacket, connector, tag */}
      {CORD.pins.map((p, i) => (
        <Group key={i}>
          <Rect x={p.x} y={p.y} width={10} height={3}>
            <LinearGradient start={vec(0, p.y)} end={vec(0, p.y + 3)} colors={['#fff1c2', '#d9b45a', '#8f6a24']} />
          </Rect>
          <Rect x={p.x} y={p.y} width={10} height={3} style="stroke" strokeWidth={0.35} color="#4a3510" />
        </Group>
      ))}
      <Jacket d={`M${CORD.jacketX0} ${CORD.jacketY} L${CORD.jacketX1} ${CORD.jacketY}`} w={7} ink={JACKET.black} cap="butt" />
      <Body x={CORD.plug.x} y={CORD.plug.y} w={CORD.plug.w} h={CORD.plug.h} r={3} ramp={MAT.plastic} />
      {[0.35, 0.55, 0.75].map((f) => (
        <Line key={f} p1={vec(CORD.plug.x + CORD.plug.w * f, CORD.plug.y + 3)} p2={vec(CORD.plug.x + CORD.plug.w * f, CORD.plug.y + CORD.plug.h - 3)} color="rgba(0,0,0,0.5)" strokeWidth={0.8} />
      ))}
      <Body x={CORD.connector.x} y={CORD.connector.y} w={CORD.connector.w} h={CORD.connector.h} r={3} ramp={MAT.plastic} />
      {[0.25, 0.4, 0.55].map((f) => (
        <Line key={f} p1={vec(CORD.connector.x + CORD.connector.w * f, CORD.connector.y + 3)} p2={vec(CORD.connector.x + CORD.connector.w * f, CORD.connector.y + CORD.connector.h - 3)} color="rgba(0,0,0,0.5)" strokeWidth={0.8} />
      ))}
      <Shadow x={CORD.tag.x} y={CORD.tag.y} w={CORD.tag.w} h={CORD.tag.h} r={1.5} blur={1.4} dx={0.6} dy={1.2} />
      <RoundedRect x={CORD.tag.x} y={CORD.tag.y} width={CORD.tag.w} height={CORD.tag.h} r={1.5}>
        <LinearGradient start={vec(0, CORD.tag.y)} end={vec(0, CORD.tag.y + CORD.tag.h)} colors={['#f6f3ea', '#d9d5c9']} />
      </RoundedRect>
      {[0.25, 0.55].map((f) => (
        <Line key={f} p1={vec(CORD.tag.x + 4, CORD.tag.y + CORD.tag.h * f + 1)} p2={vec(CORD.tag.x + CORD.tag.w - (f > 0.3 ? 12 : 6), CORD.tag.y + CORD.tag.h * f + 1)} color="rgba(40,38,34,0.55)" strokeWidth={0.8} />
      ))}
      {CORD.callouts.map((c) => (
        <Group key={c.n}>
          <Circle cx={c.cx + 0.6} cy={c.cy + 1} r={7} color="rgba(0,0,0,0.55)" />
          <Circle cx={c.cx} cy={c.cy} r={7}>
            <LinearGradient start={vec(c.cx - 7, c.cy - 7)} end={vec(c.cx + 7, c.cy + 7)} colors={['#ffe08a', INK.title, '#c9921f']} />
          </Circle>
        </Group>
      ))}
      {VERDICTS.map((v) => (
        <Group key={v.text}>
          <Shadow x={v.x} y={VERDICT_Y} w={v.w} h={VERDICT_H} r={4} blur={1.6} dx={0.6} dy={1.2} />
          <RoundedRect x={v.x} y={VERDICT_Y} width={v.w} height={VERDICT_H} r={4}>
            <LinearGradient start={vec(0, VERDICT_Y)} end={vec(0, VERDICT_Y + VERDICT_H)} colors={['#1a1d22', '#101216']} />
          </RoundedRect>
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
      overlay={(k) => (
        // One spoken description per drawing (owner answer F1): the words over it are hidden from a screen reader.
        <FigWords>
          <FigLabels labels={LABELS} k={k} />
        </FigWords>
      )}
    />
  );
}
