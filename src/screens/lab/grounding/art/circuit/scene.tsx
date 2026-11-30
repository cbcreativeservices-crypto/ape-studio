/**
 * Lesson 1 circuit — HOW IT LOOKS AND MOVES (charter §2 layer 3). The Rack
 * Unit's stage for Lesson 1: the drawing over its KEY, both inside the pinned
 * display and in FULL SCREEN (owner rule 2026-11-12: a drawing always carries
 * its key).
 *
 *   CIRCUIT — the virtual battery, knife switch, panel ammeter and power
 *     resistor in one loop (model.ts / geometry.ts, one scale, true
 *     proportions). Conventional-current arrows ride the loop ONLY while the
 *     switch is closed; they move under the decorative gate
 *     (useDecorativeMotion: reduced motion or Low-Light → still arrows, same
 *     places), and stop when the screen loses focus. They show direction,
 *     never speed (the stage's model note says so once).
 *   SHORT (DEMO) — the same loop with a clip lead across the resistor: the
 *     arrows take the jumper, the resistor is drawn bypassed, the battery
 *     reads CURRENT-LIMITED, and the lesson's warning text sits over the
 *     drawing. No number is ever shown for it (D53; engine shortCircuitDemo).
 *   AC / DC — two scope panels on ONE stated time base (50 ms, ticks every
 *     10 ms): a flat DC line at the battery's voltage and a real 60 Hz sine
 *     (geometry acTracePathD). A separate picture, not part of the loop.
 *
 * Skia draws the parts; the words are React Native Text laid over the canvas
 * at fixed point sizes (≥ 9 pt, × the full-screen text scale — the Skia trap
 * in stageAspect.ts), positioned from the same geometry anchors.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useDecorativeMotion } from '../../../../../features/settings/decorativeMotion';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import type { ResistiveLoadResult } from '../../engine/idealResistiveLoad';
import { AC_EXAMPLE_HZ, KEY_SYMBOLS, TRACE_TICK_MS, TRACE_WINDOW_MS, sig3, fmtAmps, fmtMilliamps, fmtOhms, fmtVolts, fmtWatts, type KeySymbol, type ViewId } from './model';
import {
  AMMETER,
  AMMETER_LCD,
  BATTERY,
  BLADE_OPEN_DEG,
  BOX,
  JUMPER,
  LABEL_AT,
  RAIL,
  RESISTOR,
  RES_LEAD,
  SWITCH,
  TERM,
  WIRE_POINTS,
  acTracePathD,
  arrowCount,
  dcLevelY,
  fitBox,
  flowPath,
  hiddenAt,
  jumperPathD,
  pointAlong,
  roundedPolyline,
  stageLayout,
  toScreen,
  traceLayout,
  type Fit,
  type FlowPath,
  type KeyLayout,
  type Rect as R,
} from './geometry';

/* ── ink ─────────────────────────────────────────────────────────────────── */
const INK = {
  glass: '#0b0c0f',
  keyBg: '#0c0c10',
  print: '#e9eaee',
  dim: '#a6a8b0',
  amber: colors.amber,
  blue: '#6fa8ff',
  green: '#5bff85',
  red: '#ff6b5e',
  lcd: '#9fe8b0',
} as const;
const RED_WIRE = { base: '#c0392b', edge: '#5a140e', lite: 'rgba(255,150,135,0.55)' };
const BLACK_WIRE = { base: '#25272c', edge: '#050506', lite: 'rgba(150,156,168,0.5)' };
const CLIP_LEAD = { base: '#e3bf34', edge: '#5c4a08', lite: 'rgba(255,240,170,0.6)' };

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

/* ── what the page hands the stage ───────────────────────────────────────── */
export type CircuitStageState = {
  volts: number;
  ohms: number;
  closed: boolean;
  view: ViewId;
  short: boolean;
  /** The engine's answer (idealResistiveLoad) for these values. */
  result: ResistiveLoadResult;
  /** The lesson's warning text for the short (lesson01 state 'short').alert. */
  shortAlert: string;
  /** The lesson's figure.key, in order (exactly the drawing's key lines). */
  keyItems: readonly string[];
};

/** The words a screen reader hears for the picture on the glass right now. */
export function stageSummary(st: CircuitStageState): string {
  if (st.view === 'ac_dc') {
    return `AC and DC traces on one 50 millisecond time base. The DC trace is a flat line at ${fmtVolts(st.volts)}, one polarity. The AC trace is a 60 hertz sine example that crosses zero and reverses every half cycle.`;
  }
  if (st.short) return `Short-circuit warning picture: a clip lead bypasses the resistor and the virtual source is current-limited, so no number is shown. ${st.shortAlert}`;
  const r = st.result;
  if (!r.ok) return `Circuit drawing. ${r.message}`;
  return st.closed
    ? `Circuit drawing, switch closed. Battery ${fmtVolts(r.volts)}, resistor ${fmtOhms(r.ohms)}, current ${fmtAmps(r.amps)} (${fmtMilliamps(r.amps)}), power ${fmtWatts(r.watts)}. Arrows show the current's direction from the + terminal around the loop to −.`
    : `Circuit drawing, switch open. No load current flows: 0 A, 0 W. The battery still has ${fmtVolts(r.sourceVolts)} across its terminals.`;
}

/* ── the stage ───────────────────────────────────────────────────────────── */

export function GroundingCircuitStage({ w, h, st }: { w: number; h: number; st: CircuitStageState }) {
  const ts = useStageTextScale();
  const L = useMemo(() => stageLayout(w, h, ts), [w, h, ts]);
  const sceneId = st.view === 'ac_dc' ? 'ge.01.traces' : 'ge.01.circuit';
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id={sceneId} style={{ width: w, height: L.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={stageSummary(st)} style={{ width: w, height: L.scene.h }}>
          {st.view === 'ac_dc' ? <TracesScene w={w} h={L.scene.h} ts={ts} volts={st.volts} /> : <CircuitScene w={w} h={L.scene.h} ts={ts} st={st} />}
        </View>
      </WalkAnchor>
      <WalkAnchor id="ge.01.key" style={{ width: w, height: L.key.shown }}>
        <KeyStrip w={w} layout={L.layout} shown={L.key.shown} ts={ts} view={st.view} items={st.keyItems} />
      </WalkAnchor>
    </View>
  );
}

/* ── words over the canvas ───────────────────────────────────────────────── */

function Lbl({ x, y, fs, color, children, face = 'label', align = 'center', width = 170, value = false }: { x: number; y: number; fs: number; color: string; children: string; face?: 'label' | 'mono' | 'body'; align?: 'center' | 'left' | 'right'; width?: number; value?: boolean }) {
  const family = face === 'mono' ? fonts.mono : face === 'body' ? fonts.barlowMedium : fonts.oswaldMedium;
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  return (
    <Text
      {...(value ? fitValue(fs) : { numberOfLines: 1 })}
      style={{ position: 'absolute', left, top: y - fs * 0.72, width, textAlign: align, color, fontFamily: family, fontSize: fs, lineHeight: fs * 1.35, letterSpacing: face === 'label' ? 0.6 : 0 }}
    >
      {children}
    </Text>
  );
}

/* ── the loop ────────────────────────────────────────────────────────────── */

function CircuitScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: CircuitStageState }) {
  const [bannerH, setBannerH] = useState(0);
  const banner = st.short;
  // The warning sits over the top of the drawing; the loop fits below it.
  const top = banner ? (bannerH || 66 * ts) + 2 * ts : 0;
  const fit = useMemo(() => fitBox({ x: 0, y: top, w, h: Math.max(40, h - top) }, 6 * ts), [w, h, top, ts]);
  const fs = 10.5 * ts;
  const r = st.result;
  const ok = r.ok;
  const S = (p: { x: number; y: number }) => toScreen(fit, p);
  const rLabel = st.short ? 'R bypassed' : `R = ${fmtOhms(st.ohms)}`;
  const iLabel = st.short ? 'I: no number' : ok ? `I = ${fmtAmps(r.amps)}` : 'I: —';
  const pLabel = st.short ? 'P: no number' : ok ? `P = ${fmtWatts(r.watts)}` : 'P: —';
  // The panel meter reads milliamps (its printed unit is mA): the same value
  // as the I readout, through the same formatter — one number, two units.
  const lcd = st.short ? 'LIMIT' : ok ? sig3(r.amps * 1000) : '----';
  const lcdFs = Math.min(AMMETER_LCD.h * fit.s * 0.78, 13 * ts);
  const lcdFits = lcdFs >= 9;
  const closed = st.closed || st.short;
  // The motion gates are read HERE, outside the Canvas: Skia draws its
  // children in its own renderer, which does not carry React context
  // (navigation focus) into the canvas.
  const decorative = useDecorativeMotion();
  const focused = useIsFocused();
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Group transform={[{ translateX: fit.ox }, { translateY: fit.oy }, { scale: fit.s }]}>
          <Wires />
          <Battery />
          <KnifeSwitch closed={closed} animate={decorative} />
          <Ammeter />
          <PowerResistor bypassed={st.short} />
          {st.short ? <Jumper /> : null}
          {st.short || (closed && ok) ? <FlowArrows short={st.short} run={decorative && focused} /> : null}
        </Group>
      </Canvas>
      {/* the drawing's words, from the same anchors */}
      {st.short ? (
        <>
          <Lbl x={S(LABEL_AT.batteryFace).x} y={S(LABEL_AT.batteryFace).y} fs={10 * ts} color={INK.red} width={BATTERY.w * fit.s + 6}>
            CURRENT-LIMITED
          </Lbl>
          <Lbl x={S(LABEL_AT.batteryNote).x} y={S(LABEL_AT.batteryNote).y} fs={9.5 * ts} color={INK.red} width={BATTERY.w * fit.s - 6}>
            SOURCE
          </Lbl>
        </>
      ) : (
        <>
          <Lbl x={S(LABEL_AT.batteryFace).x} y={S(LABEL_AT.batteryFace).y} fs={13 * ts} color={INK.amber} face="mono" value width={BATTERY.w * fit.s - 8}>
            {`V = ${fmtVolts(st.volts)}`}
          </Lbl>
          <Lbl x={S(LABEL_AT.batteryNote).x} y={S(LABEL_AT.batteryNote).y} fs={9.5 * ts} color={INK.dim} width={BATTERY.w * fit.s - 8}>
            VIRTUAL DC SOURCE
          </Lbl>
        </>
      )}
      <Lbl x={S(LABEL_AT.pos).x} y={S(LABEL_AT.pos).y} fs={14 * ts} color="#ff8a7a" face="label" width={20 * ts}>
        +
      </Lbl>
      <Lbl x={S(LABEL_AT.neg).x} y={S(LABEL_AT.neg).y} fs={14 * ts} color={INK.print} face="label" width={20 * ts}>
        −
      </Lbl>
      <Lbl x={S(LABEL_AT.switchState).x} y={S(LABEL_AT.switchState).y} fs={fs} color={closed ? INK.green : INK.amber}>
        {closed ? 'SWITCH CLOSED' : 'SWITCH OPEN'}
      </Lbl>
      <Lbl x={S(LABEL_AT.meterI).x} y={S(LABEL_AT.meterI).y} fs={fs} color={st.short ? INK.red : INK.print} face="mono" value width={120 * ts}>
        {iLabel}
      </Lbl>
      {lcdFits ? (
        <Lbl x={S(LABEL_AT.meterLcd).x} y={S(LABEL_AT.meterLcd).y + lcdFs * 0.08} fs={lcdFs} color={st.short ? INK.red : INK.lcd} face="mono" value width={AMMETER_LCD.w * fit.s}>
          {lcd}
        </Lbl>
      ) : null}
      <Lbl x={S(LABEL_AT.resR).x} y={S(LABEL_AT.resR).y} fs={fs} color={st.short ? INK.dim : INK.print} face="mono" value width={130 * ts}>
        {rLabel}
      </Lbl>
      <Lbl x={S(LABEL_AT.resP).x} y={S(LABEL_AT.resP).y} fs={fs} color={st.short ? INK.red : INK.print} face="mono" value width={130 * ts}>
        {pLabel}
      </Lbl>
      {banner ? (
        <View
          onLayout={(e: LayoutChangeEvent) => setBannerH(Math.round(e.nativeEvent.layout.height))}
          style={[styles.banner, { left: 6 * ts, right: 6 * ts, top: 4 * ts, paddingHorizontal: 7 * ts, paddingVertical: 5 * ts, borderRadius: 8 * ts }]}
          accessibilityLiveRegion="assertive"
        >
          <WarnHead ts={ts} />
          <Text style={[styles.bannerText, { fontSize: 10 * ts, lineHeight: 13.5 * ts }]}>{st.shortAlert}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** The warning's heading: its ⚠ breathes under the decorative gate (still
 *  under reduced motion / Low-Light, and when the screen is not in focus). */
function WarnHead({ ts }: { ts: number }) {
  const decorative = useDecorativeMotion();
  const focused = useIsFocused();
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!decorative || !focused) {
      setOn(true);
      return undefined;
    }
    // A slow blink of the sign only (never over the drawing's symbols).
    const t = setInterval(() => setOn((v) => !v), 700);
    return () => clearInterval(t);
  }, [decorative, focused]);
  return (
    <Text style={[styles.bannerHead, { fontSize: 10 * ts, lineHeight: 13.5 * ts }]}>
      <Text style={{ opacity: on ? 1 : 0.35 }}>⚠ </Text>
      SHORT CIRCUIT · WARNING ANIMATION
    </Text>
  );
}

function WireRun({ d, ink, width = 4.4 }: { d: string; ink: { base: string; edge: string; lite: string }; width?: number }) {
  const p = useMemo(() => mk(d), [d]);
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={width + 1.6} strokeCap="round" strokeJoin="round" color={ink.edge} />
      <Path path={p} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" color={ink.base} />
      {/* the insulation's sheen, lit from the upper left */}
      <Group transform={[{ translateX: -0.7 }, { translateY: -0.8 }]}>
        <Path path={p} style="stroke" strokeWidth={width * 0.24} strokeCap="round" strokeJoin="round" color={ink.lite} />
      </Group>
    </Group>
  );
}

function Wires() {
  const ds = useMemo(
    () => ({
      pos: roundedPolyline(WIRE_POINTS['w.pos_switch'], 7),
      sm: roundedPolyline(WIRE_POINTS['w.switch_meter'], 7),
      mr: roundedPolyline(WIRE_POINTS['w.meter_res'], 7),
      rn: roundedPolyline(WIRE_POINTS['w.res_neg'], 7),
    }),
    [],
  );
  return (
    <Group>
      <WireRun d={ds.pos} ink={RED_WIRE} />
      <WireRun d={ds.sm} ink={RED_WIRE} />
      <WireRun d={ds.mr} ink={RED_WIRE} />
      <WireRun d={ds.rn} ink={BLACK_WIRE} />
      {/* ring terminals on the battery blades */}
      {[TERM.pos.x, TERM.neg.x].map((x) => (
        <Group key={x}>
          <Circle cx={x} cy={TERM.pos.tabTop} r={3.1} color="#7d8088" />
          <Circle cx={x} cy={TERM.pos.tabTop} r={2.2} color="#d7dae0" />
          <Circle cx={x} cy={TERM.pos.tabTop} r={0.9} color="#3a3c42" />
        </Group>
      ))}
    </Group>
  );
}

function Battery() {
  const b = BATTERY;
  return (
    <Group>
      {/* case, lit from the upper left */}
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={3}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.35, b.y + b.h)} colors={['#4a4e56', '#2a2d33', '#17191d']} />
      </RoundedRect>
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.lid} r={3}>
        <LinearGradient start={vec(0, b.y)} end={vec(0, b.y + b.lid)} colors={['#5a5f68', '#363a41']} />
      </RoundedRect>
      <Line p1={vec(b.x + 1, b.y + b.lid)} p2={vec(b.x + b.w - 1, b.y + b.lid)} color="#121417" strokeWidth={0.9} />
      <Line p1={vec(b.x + 2, b.y + 0.7)} p2={vec(b.x + b.w - 3, b.y + 0.7)} color="rgba(255,255,255,0.22)" strokeWidth={0.8} />
      <Line p1={vec(b.x + 0.7, b.y + 2)} p2={vec(b.x + 0.7, b.y + b.h - 3)} color="rgba(255,255,255,0.12)" strokeWidth={0.8} />
      {/* the label plate the virtual voltage is printed on */}
      <RoundedRect x={b.x + 10} y={b.y + b.lid + 6} width={b.w - 20} height={b.h - b.lid - 12} r={2.5} color="#0f1114" />
      <RoundedRect x={b.x + 10} y={b.y + b.lid + 6} width={b.w - 20} height={b.h - b.lid - 12} r={2.5} style="stroke" strokeWidth={0.7} color="rgba(255,198,77,0.35)" />
      {/* terminal boots + blades: + red, − black */}
      <Terminal x={TERM.pos.x} boot={['#e0483c', '#9b2219']} />
      <Terminal x={TERM.neg.x} boot={['#3a3c42', '#121315']} />
      {/* molded polarity marks on the lid */}
      <Path path={mk(`M${TERM.pos.x + 11} ${b.y + 4.5} h4 M${TERM.pos.x + 13} ${b.y + 2.5} v4`)} style="stroke" strokeWidth={0.9} color="rgba(255,138,122,0.9)" />
      <Path path={mk(`M${TERM.neg.x - 15} ${b.y + 4.5} h4`)} style="stroke" strokeWidth={0.9} color="rgba(230,230,235,0.85)" />
    </Group>
  );
}

function Terminal({ x, boot }: { x: number; boot: [string, string] }) {
  const bx = x - TERM.bootW / 2;
  return (
    <Group>
      <RoundedRect x={bx} y={TERM.pos.bootY} width={TERM.bootW} height={TERM.bootH} r={1.6}>
        <LinearGradient start={vec(bx, TERM.pos.bootY)} end={vec(bx, TERM.pos.bootY + TERM.bootH)} colors={boot} />
      </RoundedRect>
      <Rect x={x - TERM.tabW / 2} y={TERM.pos.tabTop} width={TERM.tabW} height={TERM.pos.bootY - TERM.pos.tabTop}>
        <LinearGradient start={vec(x - TERM.tabW / 2, 0)} end={vec(x + TERM.tabW / 2, 0)} colors={['#eef0f3', '#a9adb5']} />
      </Rect>
    </Group>
  );
}

function KnifeSwitch({ closed, animate }: { closed: boolean; animate: boolean }) {
  const sw = SWITCH;
  const decorative = animate;
  const target = closed ? 0 : (-BLADE_OPEN_DEG * Math.PI) / 180;
  const angle = useSharedValue(target);
  useEffect(() => {
    // A rigid blade swinging about its pivot to its stop: a one-shot move, or
    // a jump under reduced motion (never a loop).
    angle.value = decorative ? withTiming(target, { duration: 220, easing: Easing.out(Easing.cubic) }) : target;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, decorative]);
  const px = sw.pivot.x;
  const py = sw.pivot.y;
  const blade = useDerivedValue(() => [{ translateX: px }, { translateY: py }, { rotate: angle.value }]);
  const b = sw.base;
  return (
    <Group>
      {/* insulating base */}
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={2}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + 20, b.y + b.h)} colors={['#5b3f2c', '#3a271a', '#24170e']} />
      </RoundedRect>
      <Line p1={vec(b.x + 2, b.y + 0.6)} p2={vec(b.x + b.w - 2, b.y + 0.6)} color="rgba(255,220,190,0.22)" strokeWidth={0.7} />
      {/* copper straps from the screw terminals to the hinge and the clip */}
      <Rect x={sw.screwIn.x} y={b.y - 1} width={sw.pivot.x - sw.screwIn.x} height={1.6} color="#b46d35" />
      <Rect x={sw.clipX} y={b.y - 1} width={sw.screwOut.x - sw.clipX} height={1.6} color="#b46d35" />
      {[sw.screwIn, sw.screwOut].map((s) => (
        <Group key={s.x}>
          <Circle cx={s.x} cy={s.y} r={3.3} color="#6b5531" />
          <Circle cx={s.x} cy={s.y} r={2.6}>
            <LinearGradient start={vec(s.x - 2, s.y - 2)} end={vec(s.x + 2, s.y + 2)} colors={['#f1d79c', '#a8823f']} />
          </Circle>
          <Line p1={vec(s.x - 1.8, s.y + 0.6)} p2={vec(s.x + 1.8, s.y - 0.6)} color="#5a4422" strokeWidth={0.7} />
        </Group>
      ))}
      {/* hinge post */}
      <Rect x={sw.pivot.x - 3} y={sw.pivot.y - 3} width={6} height={b.y - sw.pivot.y + 3}>
        <LinearGradient start={vec(sw.pivot.x - 3, 0)} end={vec(sw.pivot.x + 3, 0)} colors={['#e39a5c', '#9c5524']} />
      </Rect>
      {/* the blade + its insulated handle, rotating about the pivot */}
      <Group transform={blade}>
        <Rect x={0} y={-1.7} width={sw.blade} height={3.4}>
          <LinearGradient start={vec(0, -1.7)} end={vec(0, 1.7)} colors={['#f2b27a', '#c06a2e', '#8f4a1c']} />
        </Rect>
        <RoundedRect x={sw.blade} y={-3.2} width={sw.handle} height={6.4} r={3}>
          <LinearGradient start={vec(0, -3.2)} end={vec(0, 3.2)} colors={['#3d3f45', '#141518']} />
        </RoundedRect>
        <Line p1={vec(sw.blade + 2, -2.2)} p2={vec(sw.blade + sw.handle - 2, -2.2)} color="rgba(255,255,255,0.25)" strokeWidth={0.6} />
      </Group>
      {/* the clip jaws the blade drops into (drawn over the blade's end) */}
      <Rect x={sw.clipX - 3} y={sw.pivot.y - 5} width={6} height={b.y - sw.pivot.y + 5}>
        <LinearGradient start={vec(sw.clipX - 3, 0)} end={vec(sw.clipX + 3, 0)} colors={['#e39a5c', '#9c5524']} />
      </Rect>
      <Line p1={vec(sw.clipX - 3, sw.pivot.y)} p2={vec(sw.clipX + 3, sw.pivot.y)} color="#5a2e10" strokeWidth={closed ? 0 : 0.8} />
      <Circle cx={sw.pivot.x} cy={sw.pivot.y} r={1.8} color="#f3d2a5" />
    </Group>
  );
}

function Ammeter() {
  const m = AMMETER;
  const l = AMMETER_LCD;
  const unitX = m.x + m.w / 2;
  const unitY = l.y + l.h + 4.2;
  return (
    <Group>
      {/* terminal studs on the sides */}
      <Rect x={m.x - 3} y={RAIL.top - 1.6} width={3.2} height={3.2} color="#c9ccd2" />
      <Rect x={m.x + m.w - 0.2} y={RAIL.top - 1.6} width={3.2} height={3.2} color="#c9ccd2" />
      <RoundedRect x={m.x} y={m.y} width={m.w} height={m.h} r={2.6}>
        <LinearGradient start={vec(m.x, m.y)} end={vec(m.x + 10, m.y + m.h)} colors={['#3a3d43', '#1c1e22', '#0f1012']} />
      </RoundedRect>
      <RoundedRect x={m.x + 0.5} y={m.y + 0.5} width={m.w - 1} height={m.h - 1} r={2.3} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.16)" />
      <RoundedRect x={l.x} y={l.y} width={l.w} height={l.h} r={1}>
        <LinearGradient start={vec(0, l.y)} end={vec(0, l.y + l.h)} colors={['#14201a', '#0b130e']} />
      </RoundedRect>
      {/* the printed unit: mA (milliamperes) */}
      <Path
        path={mk(
          `M${unitX - 4} ${unitY + 2} V${unitY - 0.4} M${unitX - 4} ${unitY} Q${unitX - 3.3} ${unitY - 0.9} ${unitX - 2.6} ${unitY} V${unitY + 2} M${unitX - 2.6} ${unitY} Q${unitX - 1.9} ${unitY - 0.9} ${unitX - 1.2} ${unitY} V${unitY + 2} M${unitX + 0.2} ${unitY + 2} L${unitX + 2} ${unitY - 2.2} L${unitX + 3.8} ${unitY + 2} M${unitX + 1} ${unitY + 0.6} L${unitX + 3} ${unitY + 0.6}`,
        )}
        style="stroke"
        strokeWidth={0.6}
        color="#c9ccd2"
      />
    </Group>
  );
}

function PowerResistor({ bypassed }: { bypassed: boolean }) {
  const r = RESISTOR;
  return (
    <Group opacity={bypassed ? 0.5 : 1}>
      <Line p1={vec(RES_LEAD.a, RAIL.bottom)} p2={vec(r.x, RAIL.bottom)} color="#c9ccd2" strokeWidth={1.3} />
      <Line p1={vec(r.x + r.w, RAIL.bottom)} p2={vec(RES_LEAD.b, RAIL.bottom)} color="#c9ccd2" strokeWidth={1.3} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={1.2}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + 6, r.y + r.h)} colors={['#fbf8f1', '#dcd6ca', '#b9b2a4']} />
      </RoundedRect>
      <Line p1={vec(r.x + 1.5, r.y + 0.6)} p2={vec(r.x + r.w - 1.5, r.y + 0.6)} color="rgba(255,255,255,0.8)" strokeWidth={0.5} />
      {/* end caps where the leads enter the cement */}
      <Rect x={r.x} y={r.y + 1} width={1.4} height={r.h - 2} color="#9d968a" />
      <Rect x={r.x + r.w - 1.4} y={r.y + 1} width={1.4} height={r.h - 2} color="#9d968a" />
      {[RES_LEAD.a, RES_LEAD.b].map((x) => (
        <Circle key={x} cx={x} cy={RAIL.bottom} r={1.5} color="#9fa3aa" />
      ))}
    </Group>
  );
}

function Jumper() {
  const p = useMemo(() => jumperPathD(), []);
  return (
    <Group>
      <WireRun d={p} ink={CLIP_LEAD} width={3.2} />
      {/* alligator clips, jaws biting the resistor's leads */}
      {[JUMPER.a, JUMPER.b].map((q) => (
        <Group key={q.x}>
          <RoundedRect x={q.x - 2.4} y={q.y - 1} width={4.8} height={7} r={1}>
            <LinearGradient start={vec(q.x - 2.4, 0)} end={vec(q.x + 2.4, 0)} colors={['#eef0f3', '#9ea2aa']} />
          </RoundedRect>
          {/* the junction: the model joins the jumper to the lead here */}
          <Circle cx={q.x} cy={q.y} r={2.3} color="#f2f3f5" />
          <Circle cx={q.x} cy={q.y} r={2.3} style="stroke" strokeWidth={0.6} color="#1a1b1e" />
        </Group>
      ))}
    </Group>
  );
}

/* ── the current arrows ──────────────────────────────────────────────────── */

const ARROW_GAP = 22;
const ARROW_D = 'M-4.2 -4.2 L3.5 0 L-4.2 4.2 L-2 0 Z';

/** `run`: the decorative gate AND screen focus, read by the host outside the
 *  canvas (useDecorativeMotion + useIsFocused in CircuitScene). */
function FlowArrows({ short, run }: { short: boolean; run: boolean }) {
  const path = useMemo<FlowPath>(() => flowPath(short), [short]);
  const n = arrowCount(path.length, ARROW_GAP);
  const phase = useSharedValue(0.5);
  useEffect(() => {
    cancelAnimation(phase);
    if (!run) {
      phase.value = 0.5; // still arrows, in the same places
      return undefined;
    }
    phase.value = 0;
    phase.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const chevron = useMemo(() => mk(ARROW_D), []);
  return (
    <Group>
      {Array.from({ length: n }, (_, i) => (
        <FlowArrow key={`${short ? 's' : 'c'}${i}`} i={i} n={n} path={path} phase={phase} chevron={chevron} />
      ))}
    </Group>
  );
}

function FlowArrow({ i, n, path, phase, chevron }: { i: number; n: number; path: FlowPath; phase: SharedValue<number>; chevron: ReturnType<typeof mk> }) {
  const pts = path.pts;
  const cum = path.cum;
  const len = path.length;
  const hide = path.hide;
  const gap = len / n;
  const transform = useDerivedValue(() => {
    const d = (((phase.value + i) * gap) % len + len) % len;
    const p = pointAlong(pts, cum, d);
    return [{ translateX: p.x }, { translateY: p.y }, { rotate: p.a }];
  });
  const opacity = useDerivedValue(() => {
    const d = (((phase.value + i) * gap) % len + len) % len;
    return hiddenAt(hide, d) ? 0 : 1;
  });
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={chevron} color={INK.blue} />
      <Path path={chevron} style="stroke" strokeWidth={0.7} color="#0a1426" />
    </Group>
  );
}

/* ── AC / DC ─────────────────────────────────────────────────────────────── */

function TracesScene({ w, h, ts, volts }: { w: number; h: number; ts: number; volts: number }) {
  const T = useMemo(() => traceLayout({ x: 0, y: 0, w, h }, ts, TRACE_WINDOW_MS, TRACE_TICK_MS), [w, h, ts]);
  const acPath = useMemo(() => mk(acTracePathD(T.ac, AC_EXAMPLE_HZ, TRACE_WINDOW_MS, 300)), [T]);
  const dcY = dcLevelY(T.dc, volts, 12);
  const fs = 10 * ts;
  const dash = useMemo(() => [3 * ts, 3 * ts], [ts]);
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        {[T.dc, T.ac].map((p, k) => (
          <Group key={k}>
            <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={4 * ts} color="#060a08" />
            {T.ticks.map((t) => (
              <Line key={t.ms} p1={vec(t.x, p.y)} p2={vec(t.x, p.y + p.h)} color="rgba(120,210,150,0.13)" strokeWidth={1} />
            ))}
            {[0.25, 0.75].map((f) => (
              <Line key={f} p1={vec(p.x, p.y + p.h * f)} p2={vec(p.x + p.w, p.y + p.h * f)} color="rgba(120,210,150,0.10)" strokeWidth={1} />
            ))}
            {/* zero */}
            <Line p1={vec(p.x, p.y + p.h / 2)} p2={vec(p.x + p.w, p.y + p.h / 2)} color="rgba(235,235,240,0.45)" strokeWidth={1}>
              <DashPathEffect intervals={dash} />
            </Line>
            <RoundedRect x={p.x + 0.5} y={p.y + 0.5} width={p.w - 1} height={p.h - 1} r={4 * ts} style="stroke" strokeWidth={1} color="#26302a" />
          </Group>
        ))}
        <Line p1={vec(T.dc.x + 1, dcY)} p2={vec(T.dc.x + T.dc.w - 1, dcY)} color={INK.blue} strokeWidth={2.2 * ts} strokeCap="round" />
        <Path path={acPath} style="stroke" strokeWidth={2.2 * ts} strokeJoin="round" color={INK.amber} />
        {T.ticks.map((t) => (
          <Line key={`k${t.ms}`} p1={vec(t.x, T.ac.y + T.ac.h)} p2={vec(t.x, T.ac.y + T.ac.h + 3 * ts)} color="#7b8088" strokeWidth={1} />
        ))}
      </Canvas>
      <Lbl x={T.dc.x + 2 * ts} y={T.dc.y - T.titleH / 2} fs={fs} color={INK.blue} align="left" width={T.dc.w}>
        {`DC TRACE · ${fmtVolts(volts)} · ONE POLARITY`}
      </Lbl>
      <Lbl x={T.ac.x + 2 * ts} y={T.ac.y - T.titleH / 2} fs={fs} color={INK.amber} align="left" width={T.ac.w}>
        AC TRACE · 60 Hz SINE EXAMPLE · REVERSES
      </Lbl>
      {[T.dc, T.ac].flatMap((p, k) => [
        <Lbl key={`p${k}`} x={T.gutter / 2} y={p.y + p.h * 0.12} fs={fs} color={INK.print} width={T.gutter}>
          +
        </Lbl>,
        <Lbl key={`z${k}`} x={T.gutter / 2} y={p.y + p.h / 2} fs={fs} color={INK.dim} width={T.gutter}>
          0
        </Lbl>,
        <Lbl key={`m${k}`} x={T.gutter / 2} y={p.y + p.h * 0.88} fs={fs} color={INK.print} width={T.gutter}>
          −
        </Lbl>,
      ])}
      {T.ticks.map((t, k) => (
        <Lbl key={t.ms} x={t.x} y={T.axisY + fs * 0.9} fs={9.5 * ts} color={INK.dim} face="mono" width={40 * ts} align={k === T.ticks.length - 1 ? 'right' : 'center'}>
          {k === T.ticks.length - 1 ? `${t.ms} ms` : String(t.ms)}
        </Lbl>
      ))}
      <Lbl x={T.dc.x} y={T.noteY + fs * 0.8} fs={9.5 * ts} color={INK.dim} face="body" align="left" width={T.dc.w}>
        One 50 ms time base for both. Not all AC is a sine wave.
      </Lbl>
    </View>
  );
}

/* ── the KEY (always part of the drawing) ────────────────────────────────── */

function KeyStrip({ w, layout, shown, ts, view, items }: { w: number; layout: KeyLayout; shown: number; ts: number; view: ViewId; items: readonly string[] }) {
  const label = `Key: ${items.join('; ')}.`;
  const body = (
    <View pointerEvents="none" style={{ width: w, height: layout.height }}>
      <Canvas style={{ width: w, height: layout.height }}>
        <Rect x={0} y={0} width={w} height={layout.height} color={INK.keyBg} />
        <Line p1={vec(0, 0.5)} p2={vec(w, 0.5)} color="#26262d" strokeWidth={1} />
        {layout.cells.map((c) => {
          const sym = KEY_SYMBOLS[c.i];
          if (!sym) return null;
          const here = view === 'ac_dc' ? sym.inTraces : sym.inCircuit;
          return (
            <Group key={c.i} opacity={here ? 1 : 0.5}>
              <Swatch symbol={sym.symbol} r={c.swatch} />
            </Group>
          );
        })}
      </Canvas>
      <Text style={[styles.keyHead, { fontSize: 10 * ts, top: 3 * ts, left: 8 * ts }]}>KEY</Text>
      <Text style={[styles.keyNote, { fontSize: 9.5 * ts, top: 3.5 * ts, right: 8 * ts }]}>{view === 'ac_dc' ? 'DIM LINES: CIRCUIT VIEW' : 'DIM LINES: AC / DC VIEW'}</Text>
      {layout.cells.map((c) => {
        const sym = KEY_SYMBOLS[c.i];
        const text = items[c.i];
        if (!sym || text == null) return null;
        const here = view === 'ac_dc' ? sym.inTraces : sym.inCircuit;
        const letter = sym.symbol === 'letterV' ? 'V' : sym.symbol === 'letterR' ? 'R' : sym.symbol === 'letterP' ? 'P' : null;
        return (
          <View key={c.i} style={[StyleSheet.absoluteFill, { opacity: here ? 1 : 0.55 }]}>
            {letter ? (
              <Text style={{ position: 'absolute', left: c.swatch.x, top: c.swatch.y - 2 * ts, width: c.swatch.w, textAlign: 'center', color: INK.amber, fontFamily: fonts.mono, fontSize: 12 * ts, lineHeight: c.swatch.h + 4 * ts }}>
                {letter}
              </Text>
            ) : null}
            <View style={{ position: 'absolute', left: c.textX, top: c.y, width: Math.max(10, c.x + c.w - c.textX - 2 * ts), height: 15 * ts, justifyContent: 'center' }}>
              <Text {...fitValue(layout.fs)} style={{ color: INK.print, fontFamily: fonts.barlowMedium, fontSize: layout.fs, lineHeight: layout.fs * 1.3 }}>
                {text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
  if (shown < layout.height - 0.5) {
    // A short glass: the key scrolls INSIDE the display, every line still there.
    return (
      <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
        <ScrollView style={{ width: w, height: shown }} nestedScrollEnabled showsVerticalScrollIndicator persistentScrollbar>
          {body}
          <Text style={[styles.keyEnd, { fontSize: 9.5 * ts }]}>END OF THE KEY</Text>
        </ScrollView>
        <View pointerEvents="none" style={styles.moreTag}>
          <Text style={[styles.moreText, { fontSize: 9.5 * ts }]}>▼ MORE</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
      {body}
    </View>
  );
}

/** One key symbol, drawn small in its swatch box (design 24 × 12). */
function Swatch({ symbol, r }: { symbol: KeySymbol; r: R }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  switch (symbol) {
    case 'battery':
      return (
        <Group transform={t}>
          <RoundedRect x={3} y={4} width={18} height={8} r={1}>
            <LinearGradient start={vec(3, 4)} end={vec(8, 12)} colors={['#4a4e56', '#1c1f24']} />
          </RoundedRect>
          <Rect x={5} y={2.6} width={4} height={1.6} color="#e0483c" />
          <Rect x={15} y={2.6} width={4} height={1.6} color="#2c2e33" />
          <Rect x={6.3} y={1} width={1.4} height={1.8} color="#d7dae0" />
          <Rect x={16.3} y={1} width={1.4} height={1.8} color="#d7dae0" />
        </Group>
      );
    case 'terminals':
      return (
        <Group transform={t}>
          <RoundedRect x={2} y={6} width={8} height={4} r={1} color="#e0483c" />
          <Rect x={5.2} y={3.6} width={1.6} height={2.6} color="#d7dae0" />
          <Path path={mk('M2.6 2.2 h2.6 M3.9 0.9 v2.6')} style="stroke" strokeWidth={0.8} color="#ff8a7a" />
          <RoundedRect x={14} y={6} width={8} height={4} r={1} color="#2c2e33" />
          <Rect x={17.2} y={3.6} width={1.6} height={2.6} color="#d7dae0" />
          <Path path={mk('M19.6 2.2 h2.6')} style="stroke" strokeWidth={0.8} color="#e9eaee" />
        </Group>
      );
    case 'switch':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={8.5} width={22} height={3} r={0.8} color="#4a3324" />
          <Rect x={4} y={5.5} width={2} height={3.2} color="#c77a3a" />
          <Rect x={18} y={5} width={2} height={3.6} color="#c77a3a" />
          <Group transform={[{ translateX: 5 }, { translateY: 6 }, { rotate: (-30 * Math.PI) / 180 }]}>
            <Rect x={0} y={-0.6} width={14} height={1.2} color="#d98a4c" />
            <RoundedRect x={14} y={-1.3} width={4} height={2.6} r={1.2} color="#1c1d21" />
          </Group>
        </Group>
      );
    case 'resistor':
      return (
        <Group transform={t}>
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color="#c9ccd2" strokeWidth={0.9} />
          <RoundedRect x={6} y={3.6} width={12} height={4.8} r={0.8}>
            <LinearGradient start={vec(6, 3.6)} end={vec(8, 8.4)} colors={['#fbf8f1', '#bdb6a8']} />
          </RoundedRect>
        </Group>
      );
    case 'arrow':
      return (
        <Group transform={t}>
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color="#c0392b" strokeWidth={3} />
          <Group transform={[{ translateX: 13 }, { translateY: 6 }, { scale: 1.1 }]}>
            <Path path={mk(ARROW_D)} color={INK.blue} />
            <Path path={mk(ARROW_D)} style="stroke" strokeWidth={0.6} color="#0a1426" />
          </Group>
        </Group>
      );
    case 'meter':
      return (
        <Group transform={t}>
          <Rect x={1} y={5.2} width={3} height={1.6} color="#c9ccd2" />
          <Rect x={20} y={5.2} width={3} height={1.6} color="#c9ccd2" />
          <RoundedRect x={4} y={0.8} width={16} height={10.4} r={1.4} color="#202226" />
          <RoundedRect x={5.6} y={2.2} width={12.8} height={5} r={0.6} color="#14201a" />
          <Line p1={vec(7.2, 4.7)} p2={vec(16.8, 4.7)} color="rgba(159,232,176,0.55)" strokeWidth={1.2} />
        </Group>
      );
    case 'traceDc':
      return (
        <Group transform={t}>
          <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color="rgba(235,235,240,0.35)" strokeWidth={0.5} />
          <Line p1={vec(1.5, 3.2)} p2={vec(22.5, 3.2)} color={INK.blue} strokeWidth={1.4} strokeCap="round" />
        </Group>
      );
    case 'traceAc': {
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const x = 1.5 + (i / 40) * 21;
        const y = 6 - Math.sin((i / 40) * 2 * Math.PI * 1.5) * 4.2;
        d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
      }
      return (
        <Group transform={t}>
          <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color="rgba(235,235,240,0.35)" strokeWidth={0.5} />
          <Path path={mk(d)} style="stroke" strokeWidth={1.2} color={INK.amber} />
        </Group>
      );
    }
    default:
      // V, R, P: the letter itself is the symbol (drawn as text over the swatch)
      return null;
  }
}

/** The drawing's box, for anyone sizing a full-screen frame from it. */
export const CIRCUIT_ASPECT = BOX.w / BOX.h;
export type { Fit };

const styles = StyleSheet.create({
  banner: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,107,94,0.75)', backgroundColor: 'rgba(40,10,8,0.94)', gap: 1 },
  bannerHead: { color: '#ff6b5e', fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.1 },
  bannerText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium },
  keyHead: { position: 'absolute', color: colors.amber, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.4 },
  keyNote: { position: 'absolute', color: '#8f929b', fontFamily: fonts.oswaldMedium, letterSpacing: 0.6 },
  keyEnd: { paddingLeft: 8, paddingVertical: 3, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: '#6e7280', backgroundColor: INK.keyBg },
  moreTag: { position: 'absolute', right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: 'rgba(12,12,16,0.92)', borderTopLeftRadius: 4 },
  moreText: { fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: colors.amber },
});
