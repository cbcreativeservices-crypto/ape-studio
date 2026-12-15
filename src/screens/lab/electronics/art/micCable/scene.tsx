/**
 * Electronics Workbench lab, final Case A: the mic cable drawing, HOW IT
 * LOOKS (Skia). Every place and size comes from ./geometry.ts (proved in node:
 * test/electronicsCaseE5Pass2_20261214); this file only paints it. Builder
 * BENCH-E5 (TAG BENCHE5), 2026-12-14.
 *
 *   MicCablePanel   the drawing panel of benches/caseA.tsx: the box fitted to
 *                   the panel with one uniform scale, centered, the words over
 *                   it (FigLabels, never under 9 pt).
 *   micKeyCell      the KEY swatches: the same marks the drawing makes.
 *
 * Static drawing, no motion. No person, no hands.
 */
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels } from '../../../grounding/pages/DecisionCards';
import { Jacket, MAT, mkP } from '../../../grounding/art/sharedB/finish';
import type { KeyCell } from '../../bench/benchTypes';
import { cubicD } from '../solder/geometry';
import {
  INSERT_R,
  INSET_ART,
  JACKET_W,
  MALE_PIN_R_MM,
  FACE_SCALE,
  MIC_BOX,
  MIC_INK,
  PROBE,
  SHELL_R,
  SOCKET_R_MM,
  leadExitsPx,
  micCableFit,
  micCableLayout,
  type MicCableLayout,
  type MicCableScene,
  type ProbeGeom,
  type Rect as R,
  type XlrView,
} from './geometry';

const INK = {
  bench: ['#17191e', '#121418', '#0e0f12'] as const,
  shell: ['#e9ecf1', '#b9bec7', '#878c96', '#5c616b'] as const,
  shellEdge: '#2a2d33',
  insert: ['#3a3d44', '#25272c', '#151619'] as const,
  socket: '#050506',
  clamp: ['#d2d6dd', '#9aa0ab', '#5f646e'] as const,
  tip: '#c9ccd2',
  red: { base: '#c9302a', edge: '#4a0d08', lite: 'rgba(255,190,180,0.55)' },
  black: { base: '#26282d', edge: '#8d929c', lite: 'rgba(170,176,188,0.5)' },
  lead: { red: '#c23a30', black: '#2a2c31' },
  rework: MIC_INK.rework,
  inset: '#0b0d10',
  insetEdge: '#4a4e57',
  leader: '#b9bcc4',
} as const;

/* ── the parts ──────────────────────────────────────────────────────────── */

/** A connector seen from the front: the metal shell, the latch at the top, the insert, and its three contacts
 *  (female: sockets; male: pins standing inside the shell). */
function Face({ v, gender, latch }: { v: XlrView; gender: 'female' | 'male'; latch: MicCableLayout['latch'] }) {
  const sr = SHELL_R;
  const ir = INSERT_R;
  const female = gender === 'female';
  return (
    <Group>
      <Circle cx={v.cx + 1.2} cy={v.cy + 2} r={sr + 0.5} color="rgba(0,0,0,0.6)">
        <BlurMask blur={3} style="normal" />
      </Circle>
      <Circle cx={v.cx} cy={v.cy} r={sr}>
        <RadialGradient c={vec(v.cx - sr * 0.4, v.cy - sr * 0.45)} r={sr * 1.6} colors={[...INK.shell]} />
      </Circle>
      <Circle cx={v.cx} cy={v.cy} r={sr} style="stroke" strokeWidth={0.9} color={INK.shellEdge} />
      {/* the latch: the female's release tab, the male's slot, both at the top */}
      {female ? (
        <RoundedRect x={v.cx - latch.w / 2} y={v.cy - sr - latch.h} width={latch.w} height={latch.h + 1.5} r={1} color="#6c7079" />
      ) : (
        <Rect x={v.cx - latch.w / 2} y={v.cy - sr - 0.2} width={latch.w} height={latch.h} color="#121316" />
      )}
      {/* the insert: flush with the face on the female, set back inside the shell on the male */}
      <Circle cx={v.cx} cy={v.cy} r={female ? ir : ir - 0.5}>
        <RadialGradient c={vec(v.cx - ir * 0.3, v.cy - ir * 0.35)} r={ir * 1.5} colors={[...INK.insert]} />
      </Circle>
      <Circle cx={v.cx} cy={v.cy} r={female ? ir : ir - 0.5} style="stroke" strokeWidth={female ? 0.7 : 1.6} color={female ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.85)'} />
      {([1, 2, 3] as const).map((p) => {
        const c = v.cups[p];
        if (female) {
          const ring = SOCKET_R_MM.ring * FACE_SCALE;
          const hole = SOCKET_R_MM.hole * FACE_SCALE;
          return (
            <Group key={p}>
              <Circle cx={c.x} cy={c.y} r={ring} color="#3d4048" />
              <Circle cx={c.x} cy={c.y} r={hole} color={INK.socket} />
            </Group>
          );
        }
        const pr = MALE_PIN_R_MM * FACE_SCALE;
        return (
          <Group key={p}>
            <Circle cx={c.x + 0.5} cy={c.y + 0.7} r={pr + 0.4} color="rgba(0,0,0,0.7)" />
            <Circle cx={c.x} cy={c.y} r={pr}>
              <RadialGradient c={vec(c.x - pr * 0.4, c.y - pr * 0.4)} r={pr * 1.8} colors={[...MAT.brass]} />
            </Circle>
          </Group>
        );
      })}
    </Group>
  );
}

/** A strain-relief clamp where the cable comes out beside its connector: a metal band round the jacket, two screws. */
function ClampBand({ r }: { r: R }) {
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={1.6}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x, r.y + r.h)} colors={[...INK.clamp]} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={1.6} style="stroke" strokeWidth={0.6} color="#2a2d33" />
      <Circle cx={r.x + r.w * 0.3} cy={r.y + r.h / 2} r={1.3} color="#41454d" />
      <Circle cx={r.x + r.w * 0.7} cy={r.y + r.h / 2} r={1.3} color="#41454d" />
    </Group>
  );
}

/** A probe: its metal tip on the pin, its handle (with the finger guard at the top), its lead down to the meter. */
function Probe({ p }: { p: ProbeGeom }) {
  const ink = INK[p.color];
  const h = p.handle;
  return (
    <Group>
      <Path path={mkP(cubicD(p.lead))} style="stroke" strokeWidth={PROBE.leadW + 0.7} strokeCap="butt" color="#050506" />
      <Path path={mkP(cubicD(p.lead))} style="stroke" strokeWidth={PROBE.leadW} strokeCap="butt" color={INK.lead[p.color]} />
      <Line p1={vec(p.tip.x + p.tip.w / 2, p.tip.y)} p2={vec(p.tip.x + p.tip.w / 2, p.tip.y + p.tip.h)} color="#050506" strokeWidth={p.tip.w + 0.6} strokeCap="round" />
      <Line p1={vec(p.tip.x + p.tip.w / 2, p.tip.y)} p2={vec(p.tip.x + p.tip.w / 2, p.tip.y + p.tip.h)} color={INK.tip} strokeWidth={p.tip.w} strokeCap="round" />
      <RoundedRect x={h.x} y={h.y} width={h.w} height={h.h} r={2}>
        <LinearGradient start={vec(h.x, 0)} end={vec(h.x + h.w, 0)} colors={[ink.lite, ink.base, ink.base]} />
      </RoundedRect>
      <RoundedRect x={h.x} y={h.y} width={h.w} height={h.h} r={2} style="stroke" strokeWidth={0.6} color={ink.edge} />
      <RoundedRect x={h.x - 0.8} y={h.y} width={h.w + 1.6} height={2.2} r={1} color={ink.base} />
      <Circle cx={p.pin.x} cy={p.pin.y} r={1.1} color={INK.tip} />
    </Group>
  );
}

/** The close-up of one clamp: the jacket through the clamp's two plates and their screws. Gripping, the plates press
 *  on the jacket; loose, a gap shows above and below it. */
function ClampCloseUp({ box, grips }: { box: R; grips: boolean }) {
  const A = INSET_ART;
  const cx = box.x + box.w / 2;
  const half = A.jacketW / 2;
  const gap = grips ? 0 : A.looseGap;
  const upperY = A.jacketY - half - gap - A.plateH;
  const lowerY = A.jacketY + half + gap;
  const screwOff = A.plateW / 2 - A.screwR - 1;
  return (
    <Group>
      <RoundedRect x={box.x} y={box.y} width={box.w} height={box.h} r={3} color={INK.inset} />
      <RoundedRect x={box.x + 0.5} y={box.y + 0.5} width={box.w - 1} height={box.h - 1} r={3} style="stroke" strokeWidth={1} color={INK.insetEdge} />
      <Jacket d={`M${A.jacketX0} ${A.jacketY} L${A.jacketX1} ${A.jacketY}`} w={A.jacketW} cap="butt" />
      {[upperY, lowerY].map((y, i) => (
        <Group key={i}>
          <RoundedRect x={cx - A.plateW / 2} y={y} width={A.plateW} height={A.plateH} r={1}>
            <LinearGradient start={vec(0, y)} end={vec(0, y + A.plateH)} colors={[...INK.clamp]} />
          </RoundedRect>
          <RoundedRect x={cx - A.plateW / 2} y={y} width={A.plateW} height={A.plateH} r={1} style="stroke" strokeWidth={0.5} color="#2a2d33" />
        </Group>
      ))}
      {[-screwOff, screwOff].map((dx) => (
        <Group key={dx}>
          <Line p1={vec(cx + dx, upperY)} p2={vec(cx + dx, lowerY + A.plateH)} color="#8d929c" strokeWidth={1.2} />
          <Circle cx={cx + dx} cy={upperY + A.plateH / 2} r={A.screwR} color="#9aa0ab" />
          <Line p1={vec(cx + dx - A.screwR * 0.7, upperY + A.plateH / 2)} p2={vec(cx + dx + A.screwR * 0.7, upperY + A.plateH / 2)} color="#3a3d45" strokeWidth={0.6} />
        </Group>
      ))}
    </Group>
  );
}

/** The whole drawing in design units. */
function MicCableArt({ L }: { L: MicCableLayout }) {
  const box = L.box;
  return (
    <Group>
      <Rect x={0} y={0} width={box.w} height={box.h}>
        <LinearGradient start={vec(0, 0)} end={vec(0, box.h)} colors={[...INK.bench]} />
      </Rect>
      {/* the cable between the two clamps, then the clamps, then the faces in front of them */}
      <Jacket d={cubicD(L.cable)} w={JACKET_W} cap="butt" />
      <ClampBand r={L.clamps.A} />
      <ClampBand r={L.clamps.B} />
      <Face v={L.faces.A} gender="female" latch={L.latch} />
      <Face v={L.faces.B} gender="male" latch={L.latch} />
      {L.rings.map((r, i) => (
        <Circle key={i} cx={r.x} cy={r.y} r={r.r} style="stroke" strokeWidth={1.3} color={INK.rework} />
      ))}
      {L.clampRing ? <RoundedRect x={L.clampRing.x} y={L.clampRing.y} width={L.clampRing.w} height={L.clampRing.h} r={3} style="stroke" strokeWidth={1.3} color={INK.rework} /> : null}
      {L.probes.map((p) => (
        <Probe key={p.color} p={p} />
      ))}
      {L.inset ? (
        <Group>
          <Line p1={vec(L.inset.leader.x1, L.inset.leader.y1)} p2={vec(L.inset.leader.x2, L.inset.leader.y2)} color={INK.leader} strokeWidth={0.8} />
          <ClampCloseUp box={L.inset.box} grips={L.inset.grips} />
        </Group>
      ) : null}
    </Group>
  );
}

/** The drawing panel: MIC_BOX at one uniform scale (micCableFit), at the top, centered across; under it each lead
 *  runs straight on to the panel's bottom edge at leadExitsPx, where the meter panel's same lead comes up. */
export function MicCablePanel({ w, h, ts = 1, scene }: { w: number; h: number; ts?: number; scene: MicCableScene }) {
  const L = useMemo(() => micCableLayout(scene), [scene]);
  const { k, ox, boxH } = micCableFit(w, ts);
  const exits = leadExitsPx(scene.probes, w, ts);
  const dw = MIC_BOX.w * k;
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.bench[2] }}>
      <Canvas style={{ width: w, height: h }}>
        <Group transform={[{ translateX: ox }, { scale: k }]}>
          <MicCableArt L={L} />
        </Group>
        {/* the leads' tails: from the box's bottom edge on to the panel's bottom edge, where the meter's leads begin */}
        {(['red', 'black'] as const).map((c) => {
          const d = `M${ox + L.exits[c] * k} ${boxH} L${exits[c]} ${h}`;
          return (
            <Group key={c}>
              <Path path={mkP(d)} style="stroke" strokeWidth={(PROBE.leadW + 0.7) * k} strokeCap="butt" color="#050506" />
              <Path path={mkP(d)} style="stroke" strokeWidth={PROBE.leadW * k} strokeCap="butt" color={INK.lead[c]} />
            </Group>
          );
        })}
      </Canvas>
      <View pointerEvents="none" style={{ position: 'absolute', left: ox, top: 0, width: dw, height: boxH }}>
        <FigLabels labels={L.labels} k={k} />
      </View>
    </View>
  );
}

/* ── the KEY swatches (24 × 12) ─────────────────────────────────────────── */

export type MicKeyName = 'end_a' | 'end_b' | 'numbers' | 'pin1' | 'pair' | 'probes' | 'ohms' | 'ol' | 'clamp' | 'arch' | 'closeup' | 'rework';

function miniFace(female: boolean): ReactNode {
  const cx = 12;
  const cy = 6;
  // the same triangle on both faces (only the numbering is mirrored)
  const pts = [
    [cx - 2.4, cy - 1.4],
    [cx + 2.4, cy - 1.4],
    [cx, cy + 2.8],
  ];
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={5.6}>
        <RadialGradient c={vec(cx - 2, cy - 2.4)} r={9} colors={[...INK.shell]} />
      </Circle>
      <Circle cx={cx} cy={cy} r={4.6} color={INK.insert[1]} />
      {pts.map(([x, y], i) => (
        <Circle key={i} cx={x!} cy={y!} r={female ? 0.9 : 0.7} color={female ? INK.socket : MAT.brass[1]} />
      ))}
      {female ? <Rect x={cx - 1.6} y={cy - 6.8} width={3.2} height={1.4} color="#6c7079" /> : <Rect x={cx - 1.6} y={cy - 5.8} width={3.2} height={1.2} color="#121316" />}
    </Group>
  );
}

const lcd = (
  <Group>
    <RoundedRect x={1} y={0.5} width={22} height={11} r={1.5} color="#aeb9a0" />
    <RoundedRect x={1} y={0.5} width={22} height={11} r={1.5} style="stroke" strokeWidth={0.6} color="#44474f" />
  </Group>
);

/** The KEY cell for one line of the case's figure.key: the same mark the drawing (or the meter panel) makes. */
export function micKeyCell(name: MicKeyName): KeyCell {
  switch (name) {
    case 'end_a':
      return { swatch: miniFace(true) };
    case 'end_b':
      return { swatch: miniFace(false) };
    case 'numbers':
      return { swatch: <Group />, letter: '123', letterColor: MIC_INK.number };
    case 'pin1':
      return { swatch: <Group />, letter: '1', letterColor: MIC_INK.number };
    case 'pair':
      return { swatch: <Group />, letter: '2 3', letterColor: MIC_INK.number };
    case 'probes':
      return {
        swatch: (
          <Group>
            {[
              { x: 7, c: 'red' as const },
              { x: 17, c: 'black' as const },
            ].map(({ x, c }) => (
              <Group key={c}>
                <Line p1={vec(x, 0.5)} p2={vec(x, 5)} color={INK.tip} strokeWidth={1} strokeCap="round" />
                <RoundedRect x={x - 2.2} y={5} width={4.4} height={5} r={1.2} color={INK[c].base} />
                <RoundedRect x={x - 2.2} y={5} width={4.4} height={5} r={1.2} style="stroke" strokeWidth={0.5} color={INK[c].edge} />
                <Line p1={vec(x, 10)} p2={vec(x, 12)} color={INK.lead[c]} strokeWidth={1.2} />
              </Group>
            ))}
          </Group>
        ),
      };
    case 'ohms':
      return { swatch: lcd, letter: 'Ω', letterColor: '#15191a' };
    case 'ol':
      return { swatch: lcd, letter: 'OL', letterColor: '#15191a' };
    case 'clamp':
      return {
        swatch: (
          <Group>
            <Jacket d="M0 6 L24 6" w={4} cap="butt" />
            <ClampBand r={{ x: 8, y: 3, w: 8, h: 6 }} />
          </Group>
        ),
      };
    case 'arch':
      return { swatch: <Jacket d="M0 10 C5 10 5 2 10 2 C15 2 15 10 20 10 L24 10" w={3} cap="butt" /> };
    case 'closeup':
      return {
        swatch: (
          <Group>
            <RoundedRect x={4} y={1} width={19} height={10} r={1.5} color={INK.inset} />
            <RoundedRect x={4} y={1} width={19} height={10} r={1.5} style="stroke" strokeWidth={0.8} color={INK.insetEdge} />
            <Line p1={vec(0, 0)} p2={vec(4, 3)} color={INK.leader} strokeWidth={0.7} />
            <Line p1={vec(6, 6)} p2={vec(21, 6)} color={INK.black.base} strokeWidth={2.6} />
            <Rect x={11} y={3} width={5} height={1.4} color={INK.clamp[1]} />
            <Rect x={11} y={7.6} width={5} height={1.4} color={INK.clamp[1]} />
          </Group>
        ),
      };
    case 'rework':
    default:
      return {
        swatch: (
          <Group>
            <Circle cx={12} cy={6} r={4.2} style="stroke" strokeWidth={1.2} color={INK.rework} />
            <Circle cx={12} cy={6} r={1.1} color={INK.socket} />
          </Group>
        ),
      };
  }
}
