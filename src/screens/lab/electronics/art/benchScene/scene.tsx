/**
 * Electronics Workbench lab, Lesson 1 drawing: HOW IT LOOKS (charter §2
 * layer 3). The bench, painted in Skia from geometry.ts; the words are React
 * Native Text over the canvas (FigLabels, never under 9 pt); the KEY (the
 * lesson's own figure.key) sits in the same frame (FigureCanvas). Static:
 * nothing moves. No person, no hands, no maker names, no numbers on displays.
 */
import { Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { Body, Knob, Led, MAT, Recess, ScopeGlass, Screw, Shadow, mkP } from '../../../grounding/art/sharedB/finish';
import { BOX, EXTRACTOR, GEN, IRON, KEY_SWATCHES, LABELS, MAGNIFIER, MAT_AREA, METER, PLANES, SCOPE, SUPPLY, coilPath, scopeTrace } from './geometry';

const CASE_GRAY = ['#868b95', '#686d77', '#4f535c', '#3b3e45'] as const;
const CASE_DARK = ['#4d5059', '#33363d', '#24262b', '#18191d'] as const;

/** A BNC jack seen from the front: a nickel collar, its insulator, the center pin. */
function Bnc({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <Group>
      <Circle cx={x + 0.3} cy={y + 0.5} r={r + 0.3} color="rgba(0,0,0,0.5)" />
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.4)} r={r * 1.6} colors={['#f3f5f8', '#a9aeb7', '#5d626b']} />
      </Circle>
      <Circle cx={x} cy={y} r={r * 0.58} color="#e8e2cf" />
      <Circle cx={x} cy={y} r={r * 0.2} color="#b98d34" />
      <Circle cx={x} cy={y} r={r} style="stroke" strokeWidth={0.35} color="#1b1c20" />
    </Group>
  );
}

/** A display window that is switched off: dark glass, a faint reflection. */
function DarkGlass({ x, y, w, h, tint = '#0b0d10' }: { x: number; y: number; w: number; h: number; tint?: string }) {
  return (
    <Group>
      <Recess x={x} y={y} w={w} h={h} r={1.2} fill={tint} />
      <RoundedRect x={x + 0.6} y={y + 0.6} width={w - 1.2} height={h * 0.4} r={1}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h * 0.4)} colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} />
      </RoundedRect>
    </Group>
  );
}

function Room() {
  const { wall, top, apron, floor, shelf, brackets } = PLANES;
  return (
    <Group>
      <Rect x={wall.x} y={wall.y} width={wall.w} height={wall.h}>
        <LinearGradient start={vec(0, 0)} end={vec(0, wall.h)} colors={['#1d2027', '#171a20', '#121418']} />
      </Rect>
      {/* the bench top: a light gray work surface seen from a little above */}
      <Rect x={top.x} y={top.y} width={top.w} height={top.h}>
        <LinearGradient start={vec(0, top.y)} end={vec(0, top.y + top.h)} colors={['#3b3e45', '#4a4e56', '#565a63']} />
      </Rect>
      <Line p1={vec(0, top.y + 0.4)} p2={vec(343, top.y + 0.4)} color="rgba(0,0,0,0.7)" strokeWidth={0.9} />
      <Rect x={apron.x} y={apron.y} width={apron.w} height={apron.h}>
        <LinearGradient start={vec(0, apron.y)} end={vec(0, apron.y + apron.h)} colors={['#70747d', '#4a4e56', '#2e3036']} />
      </Rect>
      <Line p1={vec(0, apron.y + 0.4)} p2={vec(343, apron.y + 0.4)} color="rgba(255,255,255,0.28)" strokeWidth={0.7} />
      <Rect x={floor.x} y={floor.y} width={floor.w} height={floor.h} color="#0b0c0f" />
      {/* the shelf's brackets and board, with the shadow the board casts on the wall */}
      <Rect x={shelf.x} y={shelf.y + shelf.h} width={shelf.w} height={10}>
        <LinearGradient start={vec(0, shelf.y + shelf.h)} end={vec(0, shelf.y + shelf.h + 10)} colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']} />
      </Rect>
      {brackets.map((b, i) => (
        <Group key={i}>
          <Path path={mkP(`M${b.x} ${b.y} L${b.x + b.w} ${b.y} L${b.x + 2.4} ${b.y + b.h} L${b.x} ${b.y + b.h} Z`)}>
            <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h)} colors={[...MAT.steel]} />
          </Path>
          <Path path={mkP(`M${b.x} ${b.y} L${b.x + b.w} ${b.y} L${b.x + 2.4} ${b.y + b.h} L${b.x} ${b.y + b.h} Z`)} style="stroke" strokeWidth={0.6} color="#0b0c0f" />
          <Screw x={b.x + 2.6} y={b.y + b.h - 3.5} r={1.1} />
        </Group>
      ))}
      <Body x={shelf.x} y={shelf.y} w={shelf.w} h={shelf.h} r={1} ramp={['#6b6258', '#574f46', '#433c35', '#2f2a25']} diagonal={false} />
    </Group>
  );
}

function Oscilloscope() {
  const b = SCOPE.body;
  return (
    <Group>
      {[b.x + 8, b.x + b.w - 14].map((fx) => (
        <RoundedRect key={fx} x={fx} y={b.y + b.h - 1} width={6} height={SCOPE.feet + 1} r={1} color="#15161a" />
      ))}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2.5} ramp={CASE_GRAY} />
      <ScopeGlass {...SCOPE.screen} r={1.5} divX={10} divY={8} bezel={2} />
      <Path path={mkP(scopeTrace())} style="stroke" strokeWidth={0.9} strokeJoin="round" color="#ffd84d" />
      <RoundedRect x={SCOPE.power.x} y={SCOPE.power.y} width={SCOPE.power.w} height={SCOPE.power.h} r={0.8} color="#2a2c31" />
      {SCOPE.knobs.map((k, i) => (
        <Knob key={i} x={k.x} y={k.y} r={k.r} angle={-0.5 + i * 0.35} />
      ))}
      {SCOPE.inputs.map((c, i) => (
        <Bnc key={i} x={c.x} y={c.y} r={c.r} />
      ))}
    </Group>
  );
}

function Generator() {
  const b = GEN.body;
  const l = GEN.lcd;
  // a small wave mark on the generator's display (the waveform it is set to), no numbers
  let wave = '';
  for (let i = 0; i <= 24; i++) {
    const x = l.x + 3 + (i / 24) * 12;
    const y = l.y + l.h / 2 - 3 * Math.sin((i / 24) * Math.PI * 2);
    wave += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={CASE_GRAY} />
      <DarkGlass x={l.x} y={l.y} w={l.w} h={l.h} tint="#0a1410" />
      <Path path={mkP(wave)} style="stroke" strokeWidth={0.7} color="rgba(130,220,170,0.85)" />
      <Knob x={GEN.knob.x} y={GEN.knob.y} r={GEN.knob.r} angle={0.4} />
      {GEN.keys.map((k, i) => (
        <Group key={i}>
          <RoundedRect x={k.x + 0.3} y={k.y + 0.5} width={k.w} height={k.h} r={0.8} color="rgba(0,0,0,0.5)" />
          <RoundedRect x={k.x} y={k.y} width={k.w} height={k.h} r={0.8}>
            <LinearGradient start={vec(k.x, k.y)} end={vec(k.x, k.y + k.h)} colors={['#d9dbdf', '#a2a6ad']} />
          </RoundedRect>
        </Group>
      ))}
      <RoundedRect x={GEN.power.x} y={GEN.power.y} width={GEN.power.w} height={GEN.power.h} r={0.8} color="#2a2c31" />
      <Bnc x={GEN.output.x} y={GEN.output.y} r={GEN.output.r} />
    </Group>
  );
}

function Supply() {
  const b = SUPPLY.body;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={CASE_GRAY} />
      {SUPPLY.displays.map((d, i) => (
        <DarkGlass key={i} {...d} tint="#140b0b" />
      ))}
      <Knob x={SUPPLY.voltsKnob.x} y={SUPPLY.voltsKnob.y} r={SUPPLY.voltsKnob.r} angle={-0.3} />
      <Knob x={SUPPLY.limitKnob.x} y={SUPPLY.limitKnob.y} r={SUPPLY.limitKnob.r} angle={-1.6} />
      {SUPPLY.posts.map((p, i) => (
        <Group key={i}>
          <Circle cx={p.x + 0.4} cy={p.y + 0.6} r={p.r + 0.3} color="rgba(0,0,0,0.55)" />
          <Circle cx={p.x} cy={p.y} r={p.r}>
            <RadialGradient c={vec(p.x - p.r * 0.4, p.y - p.r * 0.4)} r={p.r * 1.6} colors={p.plus ? ['#ff9a8c', '#c8322a', '#6a120c'] : ['#6b6f78', '#25272c', '#0b0c0f']} />
          </Circle>
          <Circle cx={p.x} cy={p.y} r={p.r * 0.32} color="#d7c38a" />
          {/* the polarity mark molded beside each post: + over the red one, − over the black one */}
          <Line p1={vec(p.x - 2, p.y - p.r - 2.3)} p2={vec(p.x + 2, p.y - p.r - 2.3)} color="#e9eaee" strokeWidth={0.9} />
          {p.plus ? <Line p1={vec(p.x, p.y - p.r - 4.3)} p2={vec(p.x, p.y - p.r - 0.3)} color="#e9eaee" strokeWidth={0.9} /> : null}
        </Group>
      ))}
      <RoundedRect x={SUPPLY.power.x} y={SUPPLY.power.y} width={SUPPLY.power.w} height={SUPPLY.power.h} r={0.8} color="#1b1c20" />
      <RoundedRect x={SUPPLY.power.x + 0.8} y={SUPPLY.power.y + 0.8} width={SUPPLY.power.w - 1.6} height={SUPPLY.power.h / 2 - 0.8} r={0.5} color="#4a4d55" />
    </Group>
  );
}

function Extractor() {
  const b = EXTRACTOR.body;
  const f = EXTRACTOR.foot;
  const { cx, cy, r } = EXTRACTOR.fan;
  // the fan guard: rings and spokes over the filter
  let guard = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    guard += `M${(cx + 3 * Math.cos(a)).toFixed(2)} ${(cy + 3 * Math.sin(a)).toFixed(2)} L${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  return (
    <Group>
      <Shadow x={f.x} y={f.y + f.h - 2} w={f.w} h={3} blur={2} />
      <Path path={mkP(`M${f.x} ${b.y + b.h * 0.55} L${f.x - 1.5} ${f.y + f.h - 1.5} L${f.x + f.w + 1.5} ${f.y + f.h - 1.5} L${f.x + f.w} ${b.y + b.h * 0.55}`)} style="stroke" strokeWidth={2.2} color="#2a2c31" />
      <RoundedRect x={f.x - 3} y={f.y + f.h - 2} width={f.w + 6} height={2.5} r={1} color="#202227" />
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={3} ramp={CASE_DARK} />
      <RoundedRect x={b.x + 3.5} y={b.y + 3.5} width={b.w - 7} height={b.h - 7} r={1.5}>
        <RadialGradient c={vec(cx, cy)} r={b.w * 0.6} colors={['#2b2d30', '#1d1e21', '#141518']} />
      </RoundedRect>
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={0.8} color="#8d929c" />
      <Circle cx={cx} cy={cy} r={r * 0.68} style="stroke" strokeWidth={0.7} color="#7a7f89" />
      <Circle cx={cx} cy={cy} r={r * 0.36} style="stroke" strokeWidth={0.7} color="#7a7f89" />
      <Path path={mkP(guard)} style="stroke" strokeWidth={0.6} color="#7a7f89" />
      <Circle cx={cx} cy={cy} r={3} color="#3a3d44" />
      <Screw x={b.x + 2.2} y={b.y + 2.2} r={1} />
      <Screw x={b.x + b.w - 2.2} y={b.y + b.h - 2.2} r={1} />
    </Group>
  );
}

function IronInStand() {
  const { base, sponge, coilLow, coilHigh, handleEnd, tip, axis } = IRON;
  const nx = -axis.uy;
  const ny = axis.ux;
  return (
    <Group>
      {/* the cord runs from the handle to the back of the bench */}
      <Path path={mkP(IRON.cord)} style="stroke" strokeWidth={2} strokeCap="round" color="#0b0c0f" />
      <Path path={mkP(IRON.cord)} style="stroke" strokeWidth={1.3} strokeCap="round" color="#3a3d44" />
      {/* the weighted base, its sponge tray, the strut that holds the coil */}
      <Body x={base.x} y={base.y} w={base.w} h={base.h} r={2} ramp={MAT.steel} />
      <RoundedRect x={sponge.x} y={sponge.y} width={sponge.w} height={sponge.h} r={1.2}>
        <LinearGradient start={vec(sponge.x, sponge.y)} end={vec(sponge.x, sponge.y + sponge.h)} colors={['#e7c86e', '#c9a548', '#9c7d2e']} />
      </RoundedRect>
      <Path path={mkP(`M${coilLow.x - 4} ${base.y + 1} L${coilLow.x - 1} ${coilLow.y + 2} M${coilLow.x + 5} ${base.y + 1} L${coilLow.x + 3} ${coilLow.y + 2}`)} style="stroke" strokeWidth={1.6} color="#2a2c31" />
      {/* the iron: its tip and barrel inside the coil, its handle out of the top */}
      <Line p1={vec(tip.x, tip.y)} p2={vec(coilHigh.x, coilHigh.y)} color="#9ca0a8" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(coilHigh.x - axis.ux * 2, coilHigh.y - axis.uy * 2)} p2={vec(handleEnd.x, handleEnd.y)} color="#0b0c0f" strokeWidth={5.6} strokeCap="round" />
      <Line p1={vec(coilHigh.x - axis.ux * 2, coilHigh.y - axis.uy * 2)} p2={vec(handleEnd.x, handleEnd.y)} color="#30343b" strokeWidth={4.8} strokeCap="round" />
      <Line p1={vec(coilHigh.x + nx * -1.2, coilHigh.y + ny * -1.2)} p2={vec(handleEnd.x + nx * -1.2, handleEnd.y + ny * -1.2)} color="rgba(255,255,255,0.22)" strokeWidth={0.8} strokeCap="round" />
      {/* the coil: a spring-steel spiral round the iron */}
      <Path path={mkP(coilPath())} style="stroke" strokeWidth={1.5} strokeJoin="round" color="#2a2c31" />
      <Path path={mkP(coilPath())} style="stroke" strokeWidth={0.9} strokeJoin="round" color="#c8ccd4" />
    </Group>
  );
}

function StaticMat() {
  const m = MAT_AREA;
  return (
    <Group>
      <Shadow x={m.x} y={m.y} w={m.w} h={m.h} r={1.5} blur={1.5} dx={0.6} dy={1} opacity={0.5} />
      <RoundedRect x={m.x} y={m.y} width={m.w} height={m.h} r={1.5}>
        <LinearGradient start={vec(m.x, m.y)} end={vec(m.x + m.w * 0.3, m.y + m.h)} colors={['#4a6a83', '#3c5970', '#2f4a5f']} />
      </RoundedRect>
      <RoundedRect x={m.x} y={m.y} width={m.w} height={m.h} r={1.5} style="stroke" strokeWidth={0.7} color="#1d2d3a" />
      <Path path={mkP(m.cord)} style="stroke" strokeWidth={1.7} strokeCap="round" color="#0b0c0f" />
      <Path path={mkP(m.cord)} style="stroke" strokeWidth={1.1} strokeCap="round" color="#3a3d44" />
      <Circle cx={m.snap.x} cy={m.snap.y} r={m.snap.r}>
        <RadialGradient c={vec(m.snap.x - 0.8, m.snap.y - 0.8)} r={m.snap.r * 1.6} colors={['#f3f5f8', '#a9aeb7', '#5d626b']} />
      </Circle>
    </Group>
  );
}

function Magnifier() {
  const { base, stemTop, lens, arm } = MAGNIFIER;
  return (
    <Group>
      <Oval x={base.cx - base.rx + 1} y={base.cy - base.ry + 1.4} width={base.rx * 2} height={base.ry * 2} color="rgba(0,0,0,0.5)" />
      <Oval x={base.cx - base.rx} y={base.cy - base.ry} width={base.rx * 2} height={base.ry * 2}>
        <LinearGradient start={vec(base.cx - base.rx, base.cy - base.ry)} end={vec(base.cx + base.rx, base.cy + base.ry)} colors={[...MAT.steel]} />
      </Oval>
      <Line p1={vec(base.cx, base.cy)} p2={vec(stemTop.x, stemTop.y)} color="#0b0c0f" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(base.cx, base.cy)} p2={vec(stemTop.x, stemTop.y)} color="#8d929c" strokeWidth={1.6} strokeCap="round" />
      <Line p1={vec(arm.x1, arm.y1)} p2={vec(arm.x2, arm.y2)} color="#0b0c0f" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(arm.x1, arm.y1)} p2={vec(arm.x2, arm.y2)} color="#8d929c" strokeWidth={1.6} strokeCap="round" />
      <Circle cx={stemTop.x} cy={stemTop.y} r={2.2} color="#2a2c31" />
      {/* the lens: a ring and the glass, with its reflection */}
      <Circle cx={lens.cx} cy={lens.cy} r={lens.r}>
        <RadialGradient c={vec(lens.cx - lens.r * 0.3, lens.cy - lens.r * 0.3)} r={lens.r * 1.3} colors={['rgba(190,215,235,0.32)', 'rgba(120,150,175,0.16)', 'rgba(60,80,100,0.12)']} />
      </Circle>
      <Path path={mkP(`M${lens.cx - lens.r * 0.6} ${lens.cy - lens.r * 0.2} A${lens.r * 0.65} ${lens.r * 0.65} 0 0 1 ${lens.cx - lens.r * 0.1} ${lens.cy - lens.r * 0.62}`)} style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(255,255,255,0.55)" />
      <Circle cx={lens.cx} cy={lens.cy} r={lens.r} style="stroke" strokeWidth={2.2} color="#2a2c31" />
      <Circle cx={lens.cx} cy={lens.cy} r={lens.r} style="stroke" strokeWidth={1.2} color="#a9aeb7" />
    </Group>
  );
}

function Multimeter() {
  const b = METER.body;
  const d = METER.dial;
  // the dial's position marks round the selector
  let ticks = '';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 1.8 - Math.PI / 2;
    ticks += `M${(d.cx + (d.r + 1) * Math.cos(a)).toFixed(2)} ${(d.cy + (d.r + 1) * Math.sin(a)).toFixed(2)} L${(d.cx + (d.r + 2.6) * Math.cos(a)).toFixed(2)} ${(d.cy + (d.r + 2.6) * Math.sin(a)).toFixed(2)} `;
  }
  return (
    <Group>
      {/* the stand behind it, on the bench */}
      <Line p1={vec(b.x + 6, b.y + b.h - 4)} p2={vec(b.x + 10, b.y + b.h + 1.5)} color="#202227" strokeWidth={1.6} />
      {/* the rubber holster, then the meter's face */}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={4} ramp={['#e8b25a', '#cf9238', '#a87224', '#7c5418']} />
      <Body x={b.x + 2.2} y={b.y + 2.2} w={b.w - 4.4} h={b.h - 4.4} r={2.5} ramp={CASE_DARK} shadow={false} />
      <DarkGlass {...METER.lcd} tint="#10140f" />
      <Path path={mkP(ticks)} style="stroke" strokeWidth={0.5} color="#c9ccd2" />
      <Knob x={d.cx} y={d.cy} r={d.r} angle={-0.9} />
      {METER.jacks.map((j, i) => (
        <Group key={i}>
          <Circle cx={j.x} cy={j.y} r={j.r + 0.7} color={i === 2 ? '#8a2a22' : '#3a3d44'} />
          <Circle cx={j.x} cy={j.y} r={j.r} color="#050506" />
        </Group>
      ))}
      <Led x={b.x + b.w - 5} y={b.y + 22} r={0.7} on={false} />
    </Group>
  );
}

function BenchDrawing() {
  return (
    <Group>
      <Room />
      <Oscilloscope />
      <Generator />
      <Supply />
      <StaticMat />
      <Extractor />
      <IronInStand />
      <Magnifier />
      <Multimeter />
    </Group>
  );
}

export function BenchFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ew.01.drawing"
      keyAnchor="ew.01.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <BenchDrawing />}
      overlay={(k) => <FigLabels labels={LABELS} k={k} />}
    />
  );
}
