/**
 * Lesson 8 ground loops — HOW IT LOOKS AND MOVES (charter §2 layer 3). The
 * Rack Unit's stage for Lesson 8: the drawing over its KEY, inline and in
 * FULL SCREEN (owner rule 2026-11-12: a drawing always carries its key).
 *
 *   A mixer and a powered speaker, each on its own power cord with PE (drawn
 *   as its own green conductor, bonded to the case), joined by a balanced
 *   cable whose signal pair and shield are separate lines; the building's
 *   protective earth joins the two outlets as one conceptual path.
 *   SHOW PATHS traces each loop present with arrows riding its conductors;
 *   the arrows move under the decorative gate (useDecorativeMotion, read
 *   OUTSIDE the canvas: reduced motion or Low-Light → still arrows in the same
 *   places) and stop when the screen loses focus. They trace the path, never
 *   a direction or a speed (the loop current is AC; the stage's model note
 *   says it once). A loop the isolator breaks is drawn dashed and dim, with
 *   the break named.
 *   The modeled noise meter (top left) shows the engine's level in bars and
 *   words (engine/hum.ts groundLoopModel, an illustrative model).
 * Protective earth is drawn intact in every scenario.
 */
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useDecorativeMotion } from '../../../../../features/settings/decorativeMotion';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { arrowCount, hiddenAt, pointAlong } from '../circuit/geometry';
import { fitBox, measurePath, polylineD, splitStage, toScreen, type Pt } from '../sharedB/fit';
import { Braid, CHEVRON_PATH, ChassisMark, INK, KeyStrip, Lbl, PeMark, SwArrows, SwPair, SwPe, SwShield, mk, type KeyCellSpec } from '../sharedB/parts';
import { coilD } from '../shields/geometry';
import { KEY_SYMBOLS, groundLoopModel, keyHere, partsShown, type KeySymbol, type L08ScenarioId, type LoopId } from './model';
import { NOISE_BARS } from '../../engine/hum';
import {
  BOND1,
  BOX,
  BROKEN_LOOP,
  CHARGER,
  CORD_X,
  EARTH_Y,
  HORN,
  ISO,
  ISO_COIL,
  ISO_CORE,
  LABEL_AT,
  LAPTOP,
  LOOP_POINTS,
  METER,
  MIXER,
  OUTLET,
  OUTLET_Y,
  PE_BOND,
  RADIO,
  ROW,
  SPEAKER,
  USB_PORT,
  USB_Y,
  WALL,
  WOOFER,
  loopHide,
} from './geometry';

export type LoopStageState = {
  scenario: L08ScenarioId;
  paths: boolean;
  /** The lesson's caption for the scenario (what the screen reader hears). */
  caption: string;
  keyItems: readonly string[];
};

const PAIR = { p2: INK.amber, p3: '#d9a43a' } as const;
const LOOP_INK = '#6fa8ff';
const BAR_INK = ['#5bff85', '#b6f25a', '#ffc64d', '#ff9a3c', '#ff6b5e'] as const;

export function loopSummary(st: LoopStageState): string {
  const m = groundLoopModel(st.scenario);
  const loops = m.loops.length === 0 ? 'No loop path is complete.' : m.loops.map((l) => (l === 'usb' ? 'A second loop runs through the laptop’s USB link and its charger.' : 'A loop runs through both PE connections, the building earth and the cable shield.')).join(' ');
  return [
    st.caption,
    'The mixer and the powered speaker each keep protective earth on their own power cords.',
    loops,
    m.brokenAt ? 'The isolator breaks the shield path in the cable.' : '',
    `Modeled noise, an illustrative model: ${m.word.toLowerCase()}, ${m.bars} of ${NOISE_BARS} bars.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/* ── the stage ───────────────────────────────────────────────────────────── */

export function GroundLoopStage({ w, h, st }: { w: number; h: number; st: LoopStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => splitStage(w, h, ts, KEY_SYMBOLS.length, st.keyItems), [w, h, ts, st.keyItems]);
  const cells = useMemo<KeyCellSpec[]>(() => KEY_SYMBOLS.map((sym) => keyCell(sym, st.scenario, st.paths)), [st.scenario, st.paths]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id="ge.08.drawing" style={{ width: w, height: S.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={loopSummary(st)} style={{ width: w, height: S.scene.h }}>
          <LoopScene w={w} h={S.scene.h} ts={ts} st={st} />
        </View>
      </WalkAnchor>
      <WalkAnchor id="ge.08.key" style={{ width: w, height: S.key.shown }}>
        <KeyStrip w={w} layout={S.layout} shown={S.key.shown} ts={ts} items={st.keyItems} cells={cells} note="DIM LINES: NOT IN THIS SCENARIO" />
      </WalkAnchor>
    </View>
  );
}

function LoopScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: LoopStageState }) {
  const fit = useMemo(() => fitBox(BOX, { x: 0, y: 0, w, h }, 6 * ts), [w, h, ts]);
  const P = (p: Pt) => toScreen(fit, p);
  const W = (du: number) => du * fit.s;
  const fs = 9.5 * ts;
  const m = groundLoopModel(st.scenario);
  const parts = partsShown(st.scenario);
  const has = (p: string) => parts.includes(p as never);
  const brokenLoop = m.brokenAt ? 'pe_shield' : null;
  // The motion gates are read HERE, outside the Canvas (Skia's renderer does
  // not carry React context such as navigation focus into the canvas).
  const decorative = useDecorativeMotion();
  const focused = useIsFocused();
  const meterAt = P({ x: METER.x, y: METER.y });
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Group transform={[{ translateX: fit.ox }, { translateY: fit.oy }, { scale: fit.s }]}>
          <BuildingEarth charger={has('charger')} />
          <Mixer />
          <Speaker />
          <Cable isolator={has('isolator')} />
          {has('isolator') ? <Isolator /> : null}
          {has('laptop') ? <Laptop /> : null}
          {has('radio') ? <Radio /> : null}
          <Group>
            <Bond1 pts={BOND1.mixer} />
            <Bond1 pts={BOND1.speaker} />
            <PeCord x={CORD_X.mixer} bondY={PE_BOND.mixer.y} />
            <PeCord x={CORD_X.speaker} bondY={PE_BOND.speaker.y} />
          </Group>
          {st.paths && brokenLoop ? <BrokenLoop /> : null}
          {st.paths ? m.loops.map((l) => <LoopArrows key={l} id={l} run={decorative && focused} />) : null}
        </Group>
      </Canvas>

      {/* the modeled noise meter (words + bars, an illustrative model) */}
      <WalkAnchor id="ge.08.meter" style={{ position: 'absolute', left: meterAt.x, top: meterAt.y, width: W(METER.w), height: W(METER.h) }}>
        <View style={[styles.meter, { borderRadius: 6 * ts, paddingHorizontal: 5 * ts, paddingVertical: 2 * ts }]} accessibilityLiveRegion="polite">
          {/* tight line heights: head, bars and word fit the meter without touching */}
          <Text {...fitValue(9.5 * ts)} style={[styles.meterHead, { fontSize: 9.5 * ts, lineHeight: 11 * ts }]}>
            MODELED NOISE
          </Text>
          <View style={[styles.barsRow, { gap: 2 * ts, height: 8 * ts }]}>
            {Array.from({ length: NOISE_BARS }, (_, i) => (
              <View key={i} style={[styles.bar, { borderRadius: 1.5 * ts, backgroundColor: i < m.bars ? BAR_INK[i] : '#24262c' }]} />
            ))}
          </View>
          <Text {...fitValue(9.5 * ts)} style={[styles.meterWord, { fontSize: 9.5 * ts, lineHeight: 11 * ts, color: m.kind === 'none' ? INK.green : m.kind === 'radio' ? INK.orange : INK.amber }]}>
            {m.word}
          </Text>
        </View>
      </WalkAnchor>

      <Lbl x={P(LABEL_AT.mixer).x} y={P(LABEL_AT.mixer).y} fs={fs} color={INK.print} width={W(100)}>
        MIXER
      </Lbl>
      <Lbl x={P(LABEL_AT.speaker).x} y={P(LABEL_AT.speaker).y} fs={fs} color={INK.print} value width={W(100)}>
        POWERED SPEAKER
      </Lbl>
      <Lbl x={P(LABEL_AT.pair).x} y={P(LABEL_AT.pair).y} fs={fs} color={PAIR.p2} align="left" width={W(70)}>
        SIGNAL PAIR
      </Lbl>
      <Lbl x={P(LABEL_AT.shield).x} y={P(LABEL_AT.shield).y} fs={fs} color={INK.shield} align="left" width={W(48)}>
        SHIELD
      </Lbl>
      <Lbl x={P(LABEL_AT.peMixer).x} y={P(LABEL_AT.peMixer).y} fs={fs} color={INK.pe} align="left" width={W(40)}>
        PE
      </Lbl>
      <Lbl x={P(LABEL_AT.peSpeaker).x} y={P(LABEL_AT.peSpeaker).y} fs={fs} color={INK.pe} align="right" width={W(40)}>
        PE
      </Lbl>
      <Lbl x={P(LABEL_AT.outlet.mixer).x} y={P(LABEL_AT.outlet.mixer).y} fs={fs} color={INK.dim} align="left" width={W(44)}>
        OUTLET
      </Lbl>
      <Lbl x={P(LABEL_AT.outlet.speaker).x} y={P(LABEL_AT.outlet.speaker).y} fs={fs} color={INK.dim} align="right" width={W(44)}>
        OUTLET
      </Lbl>
      <Lbl x={P(LABEL_AT.earth).x} y={P(LABEL_AT.earth).y} fs={fs} color={INK.pe} value width={W(190)}>
        BUILDING PE · ONE CONCEPTUAL PATH
      </Lbl>
      {has('isolator') ? (
        <Lbl x={P(LABEL_AT.iso).x} y={P(LABEL_AT.iso).y} fs={fs} color={INK.print} width={W(56)}>
          ISOLATOR
        </Lbl>
      ) : null}
      {st.paths && brokenLoop ? (
        <Lbl x={P(LABEL_AT.broken).x} y={P(LABEL_AT.broken).y} fs={fs} color={INK.blue} value width={W(110)}>
          LOOP BROKEN HERE
        </Lbl>
      ) : null}
      {has('laptop') ? (
        <Lbl x={P(LABEL_AT.laptop).x} y={P(LABEL_AT.laptop).y} fs={fs} color={INK.print} value width={W(90)}>
          LAPTOP ON CHARGER
        </Lbl>
      ) : null}
      {has('radio') ? (
        <>
          <Lbl x={P(LABEL_AT.radio).x} y={P(LABEL_AT.radio).y} fs={fs} color={INK.orange} align="left" width={W(70)}>
            RADIO
          </Lbl>
          <Lbl x={P(LABEL_AT.radio).x} y={P(LABEL_AT.radio).y + 11 * ts} fs={fs} color={INK.orange} align="left" width={W(70)} value>
            TRANSMITTER
          </Lbl>
        </>
      ) : null}
    </View>
  );
}

/* ── parts ───────────────────────────────────────────────────────────────── */

function Mixer() {
  const r = MIXER;
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.4, r.y + r.h)} colors={['#3c4048', '#24272d', '#16181c']} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3} style="stroke" strokeWidth={1.6} color={INK.steel} />
      {/* six channel strips: three knobs and a fader slot each */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = r.x + 9 + i * 13;
        return (
          <Group key={i}>
            {[60, 67, 74].map((y) => (
              <Circle key={y} cx={x} cy={y} r={2.2} color="#5d616a" />
            ))}
            <Rect x={x - 0.6} y={80} width={1.2} height={13} color="#08090b" />
            <Rect x={x - 2.4} y={84 + (i % 3) * 2} width={4.8} height={2.4} color="#c9ccd2" />
          </Group>
        );
      })}
      {/* the output connector's two pair leads */}
      <Line p1={vec(r.x + r.w - 10, ROW.p2)} p2={vec(WALL.mixer, ROW.p2)} color={PAIR.p2} strokeWidth={1.2} />
      <Line p1={vec(r.x + r.w - 10, ROW.p3)} p2={vec(WALL.mixer, ROW.p3)} color={PAIR.p3} strokeWidth={1.2} />
    </Group>
  );
}

function Speaker() {
  const r = SPEAKER;
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={4}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.5, r.y + r.h)} colors={['#34373e', '#1d1f24', '#121317']} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={4} style="stroke" strokeWidth={1.6} color={INK.steel} />
      <RoundedRect x={HORN.x} y={HORN.y} width={HORN.w} height={HORN.h} r={2} color="#0c0d10" />
      <Path path={mk(`M${HORN.x + 3} ${HORN.y + 3} L${HORN.x + HORN.w / 2 - 2} ${HORN.y + HORN.h / 2} L${HORN.x + 3} ${HORN.y + HORN.h - 3} M${HORN.x + HORN.w - 3} ${HORN.y + 3} L${HORN.x + HORN.w / 2 + 2} ${HORN.y + HORN.h / 2} L${HORN.x + HORN.w - 3} ${HORN.y + HORN.h - 3}`)} style="stroke" strokeWidth={0.8} color="#4a4d55" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r} color="#0b0c0e" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r} style="stroke" strokeWidth={1.4} color="#4a4d55" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r * 0.62}>
        <LinearGradient start={vec(WOOFER.x - 12, WOOFER.y - 12)} end={vec(WOOFER.x + 12, WOOFER.y + 12)} colors={['#3a3d44', '#15161a']} />
      </Circle>
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r * 0.22} color="#2a2c31" />
      <Line p1={vec(WALL.speaker, ROW.p2)} p2={vec(WALL.speaker + 8, ROW.p2)} color={PAIR.p2} strokeWidth={1.2} />
      <Line p1={vec(WALL.speaker, ROW.p3)} p2={vec(WALL.speaker + 8, ROW.p3)} color={PAIR.p3} strokeWidth={1.2} />
    </Group>
  );
}

/** The balanced cable: pair on two rows, the shield on its own row; with the
 *  isolator in place the shield stops at each side of it. */
function Cable({ isolator }: { isolator: boolean }) {
  const a = WALL.mixer;
  const b = WALL.speaker;
  const spans: [number, number][] = isolator ? [[a, ISO.x], [ISO.x + ISO.w, b]] : [[a, b]];
  return (
    <Group>
      {spans.map(([x0, x1]) => (
        <Group key={x0}>
          <Line p1={vec(x0, ROW.p2)} p2={vec(x1, ROW.p2)} color={PAIR.p2} strokeWidth={2} />
          <Line p1={vec(x0, ROW.p3)} p2={vec(x1, ROW.p3)} color={PAIR.p3} strokeWidth={2} />
          <Braid x0={x0} x1={x1} y={ROW.shield} />
        </Group>
      ))}
      {[a, b].map((x) => (
        <Group key={x}>
          {[ROW.p2, ROW.p3, ROW.shield].map((y) => (
            <Circle key={y} cx={x} cy={y} r={1.8} color="#f2f3f5" />
          ))}
        </Group>
      ))}
    </Group>
  );
}

function Isolator() {
  const pri = useMemo(() => mk(coilD(ISO_COIL.pri, 1, ISO_COIL.top, ISO_COIL.bottom, ISO_COIL.turns, ISO_COIL.bulge)), []);
  const sec = useMemo(() => mk(coilD(ISO_COIL.sec, -1, ISO_COIL.top, ISO_COIL.bottom, ISO_COIL.turns, ISO_COIL.bulge)), []);
  return (
    <Group>
      <RoundedRect x={ISO.x} y={ISO.y} width={ISO.w} height={ISO.h} r={3} color="#14151a" />
      <RoundedRect x={ISO.x} y={ISO.y} width={ISO.w} height={ISO.h} r={3} style="stroke" strokeWidth={1} color="#8a8e98" />
      <Line p1={vec(ISO.x, ROW.p2)} p2={vec(ISO_COIL.pri, ROW.p2)} color={PAIR.p2} strokeWidth={1.3} />
      <Line p1={vec(ISO.x, ROW.p3)} p2={vec(ISO_COIL.pri, ROW.p3)} color={PAIR.p3} strokeWidth={1.3} />
      <Line p1={vec(ISO_COIL.sec, ROW.p2)} p2={vec(ISO.x + ISO.w, ROW.p2)} color={PAIR.p2} strokeWidth={1.3} />
      <Line p1={vec(ISO_COIL.sec, ROW.p3)} p2={vec(ISO.x + ISO.w, ROW.p3)} color={PAIR.p3} strokeWidth={1.3} />
      <Path path={pri} style="stroke" strokeWidth={1.4} color="#e0a35a" />
      <Path path={sec} style="stroke" strokeWidth={1.4} color="#e0a35a" />
      {ISO_CORE.map((x) => (
        <Line key={x} p1={vec(x, ISO.y + 5)} p2={vec(x, ISO.y + ISO.h - 5)} color="#9a9ea8" strokeWidth={1.1} />
      ))}
      {[ISO.x, ISO.x + ISO.w].map((x) => (
        <Circle key={x} cx={x} cy={ROW.shield} r={1.9} color={INK.shield} />
      ))}
    </Group>
  );
}

function Laptop() {
  const { screen: s, base: b } = LAPTOP;
  const usb = polylineD([{ x: USB_PORT.x, y: USB_PORT.y }, { x: USB_PORT.x, y: USB_Y }, { x: b.x, y: USB_Y }]);
  const chargerCord = polylineD([{ x: b.x + b.w, y: USB_Y }, { x: CHARGER.x, y: USB_Y }]);
  const toOutlet = polylineD([{ x: CHARGER.x + CHARGER.w, y: USB_Y }, { x: CORD_X.charger, y: USB_Y }, { x: CORD_X.charger, y: OUTLET_Y }]);
  return (
    <Group>
      <Path path={mk(usb)} style="stroke" strokeWidth={2.2} strokeJoin="round" color="#6b6f78" />
      <RoundedRect x={s.x} y={s.y} width={s.w} height={s.h} r={2} color="#1e2026" />
      <RoundedRect x={s.x + 2} y={s.y + 2} width={s.w - 4} height={s.h - 4} r={1} color="#0d1726" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#a9adb5', '#5d616a']} />
      </RoundedRect>
      {/* the charger: a brick on a cord whose PE runs to its own outlet */}
      <Path path={mk(chargerCord)} style="stroke" strokeWidth={1.8} color="#2a2c31" />
      <RoundedRect x={CHARGER.x} y={CHARGER.y} width={CHARGER.w} height={CHARGER.h} r={1.5} color="#2b2d33" />
      <Path path={mk(toOutlet)} style="stroke" strokeWidth={4.2} strokeJoin="round" color="#1c1d21" />
      <Path path={mk(toOutlet)} style="stroke" strokeWidth={1.1} strokeJoin="round" color={INK.pe} />
      <Outlet x={CORD_X.charger} />
    </Group>
  );
}

function Radio() {
  const { body, antenna, arcs } = RADIO;
  return (
    <Group>
      <Line p1={vec(antenna.x, body.y)} p2={vec(antenna.x, antenna.top)} color="#9a9ea8" strokeWidth={1.4} strokeCap="round" />
      <RoundedRect x={body.x} y={body.y} width={body.w} height={body.h} r={2.4} color="#2b2d33" />
      <RoundedRect x={body.x + 2} y={body.y + 4} width={body.w - 4} height={7} r={1} color="#14202a" />
      {/* the radiated field, as a symbol: three arcs below the radio */}
      {arcs.map((r) => (
        <Path key={r} path={mk(arcD(body.x + body.w / 2, body.y + body.h - 2, r))} style="stroke" strokeWidth={1} color="rgba(255,154,60,0.75)" />
      ))}
    </Group>
  );
}
function arcD(cx: number, cy: number, r: number): string {
  const a0 = (35 * Math.PI) / 180;
  const a1 = (145 * Math.PI) / 180;
  return `M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`;
}

function Bond1({ pts }: { pts: Pt[] }) {
  const p = useMemo(() => mk(polylineD(pts)), [pts]);
  const end = pts[pts.length - 1];
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={1.3} color={INK.steel} />
      <ChassisMark x={end.x} y={end.y} />
    </Group>
  );
}

/** A power cord whose PE conductor bonds the case at the PE mark and runs to
 *  the outlet's earth contact. Always connected. */
function PeCord({ x, bondY }: { x: number; bondY: number }) {
  return (
    <Group>
      <Line p1={vec(x, bondY + 6)} p2={vec(x, OUTLET_Y)} color="#1c1d21" strokeWidth={4.4} strokeCap="butt" />
      <Line p1={vec(x, bondY + 6)} p2={vec(x, OUTLET_Y)} color={INK.pe} strokeWidth={1.2} />
      <PeMark x={x} y={bondY} />
      <Outlet x={x} />
    </Group>
  );
}

function Outlet({ x }: { x: number }) {
  const l = x - OUTLET.w / 2;
  return (
    <Group>
      <RoundedRect x={l} y={OUTLET_Y} width={OUTLET.w} height={OUTLET.h} r={2} color="#d9d6cf" />
      <Rect x={l + 3.6} y={OUTLET_Y + 3} width={1.4} height={4.4} color="#1c1d21" />
      <Rect x={l + OUTLET.w - 5} y={OUTLET_Y + 3} width={1.4} height={4.4} color="#1c1d21" />
      <Circle cx={x} cy={OUTLET_Y + 10.2} r={1.6} color="#1c1d21" />
    </Group>
  );
}

/** The building's protective earth joining the outlets (one conceptual path). */
function BuildingEarth({ charger }: { charger: boolean }) {
  const dash = useMemo(() => [4, 3], []);
  const d = polylineD([{ x: CORD_X.mixer, y: OUTLET_Y + OUTLET.h }, { x: CORD_X.mixer, y: EARTH_Y }, { x: CORD_X.speaker, y: EARTH_Y }, { x: CORD_X.speaker, y: OUTLET_Y + OUTLET.h }]);
  return (
    <Group>
      <Path path={mk(d)} style="stroke" strokeWidth={1.4} color={INK.pe}>
        <DashPathEffect intervals={dash} />
      </Path>
      {charger ? (
        <Line p1={vec(CORD_X.charger, OUTLET_Y + OUTLET.h)} p2={vec(CORD_X.charger, EARTH_Y)} color={INK.pe} strokeWidth={1.4}>
          <DashPathEffect intervals={dash} />
        </Line>
      ) : null}
    </Group>
  );
}

/** The loop the isolator breaks: its path dashed and dim, open at the
 *  isolator (the shield does not continue through it). */
function BrokenLoop() {
  const dash = useMemo(() => [2.5, 3], []);
  const d = useMemo(() => polylineD(BROKEN_LOOP), []);
  return (
    <Group opacity={0.5}>
      <Path path={mk(d)} style="stroke" strokeWidth={1.2} color={LOOP_INK}>
        <DashPathEffect intervals={dash} />
      </Path>
    </Group>
  );
}

/* ── the loop arrows ─────────────────────────────────────────────────────── */

const ARROW_GAP = 26;

/** `run`: the decorative gate AND screen focus, read by the host outside the
 *  canvas. Still arrows, in the same places, when it is false. */
function LoopArrows({ id, run }: { id: LoopId; run: boolean }) {
  const path = useMemo(() => {
    const pts = LOOP_POINTS[id].map((p) => ({ x: p.x, y: p.y }));
    const { cum, length } = measurePath(pts);
    return { pts, cum, length, hide: loopHide(id, cum) };
  }, [id]);
  const n = arrowCount(path.length, ARROW_GAP);
  const phase = useSharedValue(0.5);
  useEffect(() => {
    cancelAnimation(phase);
    if (!run) {
      phase.value = 0.5;
      return undefined;
    }
    phase.value = 0;
    phase.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const chevron = useMemo(() => mk(CHEVRON_PATH), []);
  return (
    <Group>
      <Path path={mk(polylineD(path.pts))} style="stroke" strokeWidth={5} strokeJoin="round" color="rgba(111,168,255,0.16)" />
      {Array.from({ length: n }, (_, i) => (
        <LoopArrow key={`${id}${i}`} i={i} n={n} path={path} phase={phase} chevron={chevron} />
      ))}
    </Group>
  );
}

function LoopArrow({ i, n, path, phase, chevron }: { i: number; n: number; path: { pts: Pt[]; cum: number[]; length: number; hide: [number, number][] }; phase: SharedValue<number>; chevron: ReturnType<typeof mk> }) {
  const pts = path.pts;
  const cum = path.cum;
  const len = path.length;
  const hide = path.hide;
  const gap = len / n;
  const transform = useDerivedValue(() => {
    const d = ((((phase.value + i) * gap) % len) + len) % len;
    const p = pointAlong(pts, cum, d);
    return [{ translateX: p.x }, { translateY: p.y }, { rotate: p.a }, { scale: 1.15 }];
  });
  const opacity = useDerivedValue(() => {
    const d = ((((phase.value + i) * gap) % len) + len) % len;
    return hiddenAt(hide, d) ? 0 : 1;
  });
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={chevron} color={LOOP_INK} />
      <Path path={chevron} style="stroke" strokeWidth={0.6} color="#0a1426" />
    </Group>
  );
}

/* ── the KEY's swatches ──────────────────────────────────────────────────── */

function keyCell(sym: KeySymbol, s: L08ScenarioId, paths: boolean): KeyCellSpec {
  const here = keyHere(sym, s, paths);
  switch (sym) {
    case 'mixer':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={1} y={1.5} width={22} height={9} r={1} color="#2c2f35" />
            {[5, 10, 15, 20].map((x) => (
              <Circle key={x} cx={x} cy={4.5} r={1.1} color="#80848c" />
            ))}
            {[5, 10, 15, 20].map((x) => (
              <Rect key={`f${x}`} x={x - 1.2} y={7} width={2.4} height={1.4} color="#c9ccd2" />
            ))}
          </Group>
        ),
      };
    case 'speaker':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={6} y={0.5} width={12} height={11} r={1} color="#2c2f35" />
            <Circle cx={12} cy={7.2} r={3.4} color="#0b0c0e" />
            <Rect x={9} y={1.6} width={6} height={2} color="#0b0c0e" />
          </Group>
        ),
      };
    case 'pe':
      return { here, swatch: <SwPe /> };
    case 'pair':
      return { here, swatch: <SwPair /> };
    case 'shield':
      return { here, swatch: <SwShield /> };
    case 'loop':
      return { here, swatch: SwArrows(LOOP_INK) };
    case 'isolator':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={4} y={0.5} width={16} height={11} r={1.5} style="stroke" strokeWidth={0.9} color="#8a8e98" />
            <Path path={mk(coilD(9, 1, 2.5, 9.5, 2, 3))} style="stroke" strokeWidth={1} color="#e0a35a" />
            <Path path={mk(coilD(15, -1, 2.5, 9.5, 2, 3))} style="stroke" strokeWidth={1} color="#e0a35a" />
          </Group>
        ),
      };
    case 'laptop':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={5} y={1} width={14} height={8} r={1} color="#1e2026" />
            <Rect x={6.2} y={2.2} width={11.6} height={5.6} color="#0d1726" />
            <Rect x={3} y={9} width={18} height={2} color="#a9adb5" />
          </Group>
        ),
      };
    case 'radio':
      return {
        here,
        swatch: (
          <Group>
            <Line p1={vec(9, 4)} p2={vec(9, 0.5)} color="#9a9ea8" strokeWidth={1} />
            <RoundedRect x={7} y={4} width={6} height={7.5} r={1} color="#3a3c42" />
            <Path path={mk(arcD(10, 6, 5.5))} style="stroke" strokeWidth={0.8} color={INK.orange} />
          </Group>
        ),
      };
    case 'meter':
    default:
      return {
        here,
        swatch: (
          <Group>
            {[0, 1, 2, 3, 4].map((i) => (
              <RoundedRect key={i} x={1 + i * 4.6} y={3} width={3.8} height={6} r={0.8} color={i < 3 ? BAR_INK[i] : '#2a2c31'} />
            ))}
          </Group>
        ),
      };
  }
}

const styles = StyleSheet.create({
  meter: { flex: 1, borderWidth: 1, borderColor: '#2c2f36', backgroundColor: 'rgba(12,13,16,0.92)', justifyContent: 'space-between' },
  meterHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, letterSpacing: 1 },
  barsRow: { flexDirection: 'row' },
  bar: { flex: 1 },
  meterWord: { fontFamily: fonts.oswaldMedium, letterSpacing: 0.5 },
});

