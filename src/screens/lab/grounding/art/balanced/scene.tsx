/**
 * Lesson 6 balanced lines — HOW IT LOOKS (charter §2 layer 3). The Rack Unit's
 * stage for Lesson 6: the drawing over its KEY, inline and in FULL SCREEN.
 *
 *   TRACES — V+, V− and the receiver's OUTPUT on ONE time base (10 ms, ticks
 *     every 2 ms), drawn from the engine's samples (model tracesFor →
 *     differentialSignal, with the engine's seeded noise). The wanted signal
 *     s is drawn dashed behind the output, so what is left over shows.
 *   CABLE — the XLR mating face (male, pin side, the shell separate from
 *     pin 1), the TRS plug (tip, ring, sleeve), the noise n arriving the same
 *     on both conductors, and the cable: a twisted pair in a shield, or one
 *     conductor in a shield for UNBALANCED. Every conductor is named in
 *     words, never by color alone.
 *
 * Static: nothing on this stage moves (the traces are a picture of one
 * window of time). Words are React Native Text over the canvas at fixed point
 * sizes (≥ 9 pt, × the full-screen text scale), placed from the geometry.
 */
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurMask, Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import type { SourceType } from '../../engine/differentialSignal';
import { stageSplit, type Rect as KR } from '../keyStripA/geometry';
import { keyLineW } from '../sharedB/textWidth';
import { KeyStripA } from '../keyStripA/scene';
import { BraidTube, MAT, RoundRecess, ScopeGlass, Shadow } from '../sharedB/finish';
import { FULL_SCALE, KEY_SYMBOLS, TICK_MS, WINDOW_MS, XLR_PINS, XLR_VIEW, keyHere, type Traces } from './model';
import {
  AXIS_Y,
  BOX,
  CABLE,
  LABEL_AT,
  LEADS,
  NOISE_AT,
  PANEL_OUT,
  PANEL_VM,
  PANEL_VP,
  RECEIVER,
  RX_IN,
  RX_OUT,
  TRS,
  MONO_DIGIT,
  XLR,
  XLR_PIN_R,
  fitBox,
  polyD,
  strandPathD,
  ticks,
  toScreen,
  tracePathD,
  valueY,
  xlrHeadW,
  xlrPin,
  xlrPinNumbers,
  type Pt,
  type Rect as R,
} from './geometry';

const INK = {
  glass: '#0b0c0f',
  print: '#e9eaee',
  dim: '#a6a8b0',
  amber: colors.amber,
  plus: '#ffb347',
  minus: '#6fa8ff',
  out: '#9fe8b0',
  noise: '#ff8a3d',
  s: 'rgba(235,235,240,0.55)',
};

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

export type BalancedStageState = {
  source: SourceType;
  /** null = the engine refused the inputs (never drawn as a number). */
  traces: Traces | null;
  noisePct: number;
  /** MISMATCH in percent (0 on an unbalanced line: it has no second leg). */
  mismatchPct: number;
  keyItems: readonly string[];
  summary: string;
};

export function BalancedStage({ w, h, st }: { w: number; h: number; st: BalancedStageState }) {
  const ts = useStageTextScale();
  // The key scrolls sooner on a short glass: the picture keeps 70 % of its design height.
  const L = useMemo(() => stageSplit(w, h, ts, st.keyItems.length, st.keyItems, Math.round(BOX.h * 0.7), keyLineW), [w, h, ts, st.keyItems]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <View accessible accessibilityRole="image" accessibilityLabel={st.summary} style={{ width: w, height: L.scene.h }}>
        <BalancedScene w={w} h={L.scene.h} ts={ts} st={st} />
      </View>
      <WalkAnchor id="ge.06.key" style={{ width: w, height: L.key.shown }}>
        <KeyStripA
          w={w}
          layout={L.layout}
          shown={L.key.shown}
          ts={ts}
          items={st.keyItems}
          swatch={(i, r) => <Swatch i={i} r={r} />}
          here={(i) => keyHere(KEY_SYMBOLS[i], st.source)}
          letter={(i) => (KEY_SYMBOLS[i] === 's' ? { text: 's', color: INK.print } : KEY_SYMBOLS[i] === 'n' ? { text: 'n', color: INK.noise } : null)}
          note={st.source === 'unbalanced' ? 'DIM LINES: NOT IN AN UNBALANCED LINE' : undefined}
        />
      </WalkAnchor>
    </View>
  );
}

function Lbl({ x, y, fs, color, children, face = 'label', align = 'center', width = 120, wrap = false }: { x: number; y: number; fs: number; color: string; children: string; face?: 'label' | 'mono' | 'body'; align?: 'center' | 'left' | 'right'; width?: number; wrap?: boolean }) {
  const family = face === 'mono' ? fonts.mono : face === 'body' ? fonts.barlowMedium : fonts.oswaldMedium;
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  // `wrap`: a label too long for its room takes a second line BELOW (never cut off).
  const two = wrap && labelW(children, fs) > width;
  return (
    <Text allowFontScaling={false} {...(two ? { numberOfLines: 2 } : fitValue(fs))} style={{ position: 'absolute', left, top: y - fs * 0.72, width, textAlign: align, color, fontFamily: family, fontSize: fs, lineHeight: fs * 1.35, letterSpacing: face === 'label' ? 0.5 : 0 }}>
      {children}
    </Text>
  );
}

const PANEL_TITLES: Readonly<Record<SourceType, { vp: string; vm: string }>> = {
  differential: { vp: 'V+ · XLR PIN 2 / TRS TIP · 0.5s + n', vm: 'V− · XLR PIN 3 / TRS RING · −0.5s + n' },
  impedance_balanced: { vp: 'V+ · XLR PIN 2 / TRS TIP · s + n', vm: 'V− · XLR PIN 3 / TRS RING · n (NO SIGNAL)' },
  unbalanced: { vp: 'SIGNAL CONDUCTOR · s + n', vm: '− INPUT · THE RETURN IN THE SHIELD (0)' },
};
/** The same titles for a narrow glass (the pins are in the KEY), so a title
 *  is never cut off (browser check 2026-11-29). */
const PANEL_TITLES_SHORT: Readonly<Record<SourceType, { vp: string; vm: string }>> = {
  differential: { vp: 'V+ · 0.5s + n', vm: 'V− · −0.5s + n' },
  impedance_balanced: { vp: 'V+ · s + n', vm: 'V− · n (NO SIGNAL)' },
  unbalanced: { vp: 'SIGNAL · s + n', vm: '− INPUT · RETURN (0)' },
};
/** A label's printed width (pt), estimated on the safe side: 0.45 em a
 *  character plus its 0.5 pt letter spacing. The drawing's own labels measure
 *  0.38 to 0.44 em a character in this face, so the guess is 2 to 20 % over.
 *  (It was 0.55 em: 22 to 44 % over, which put the short titles on a 360 or
 *  375 pt wide phone that has room for the full ones. Pass-1 redo, G-ART1-008.) */
const labelW = (text: string, fs: number): number => text.length * (fs * 0.45 + 0.5);

/** A panel title on its own dark backing, so a peak of the trace (the same
 *  color as its title) never runs through the letters (pass-1 redo,
 *  G-ART1-010). The backing is as wide as the words, never the whole panel. */
function TitleLbl({ x, y, fs, color, width, children }: { x: number; y: number; fs: number; color: string; width: number; children: string }) {
  return (
    <View pointerEvents="none" style={[styles.titleBack, { left: x - 3, top: y - fs * 0.72, maxWidth: width + 6 }]}>
      <Text allowFontScaling={false} {...fitValue(fs)} style={{ color, fontFamily: fonts.oswaldMedium, fontSize: fs, lineHeight: fs * 1.35, letterSpacing: 0.5 }}>
        {children}
      </Text>
    </View>
  );
}

function BalancedScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: BalancedStageState }) {
  const fit = useMemo(() => fitBox({ x: 0, y: 0, w, h }, 5 * ts), [w, h, ts]);
  const S = (q: Pt) => toScreen(fit, q);
  const fs = 9.5 * ts;
  const t = st.traces;
  const unbal = st.source === 'unbalanced';
  // With MISMATCH above 0 % the V+ leg picks up more noise than V−: its title says so (audit pass 2, G2-002).
  const extra = !unbal && st.mismatchPct > 0 ? ' + extra' : '';
  const fullTitles = { vp: PANEL_TITLES[st.source].vp + extra, vm: PANEL_TITLES[st.source].vm };
  const paths = useMemo(
    () =>
      t
        ? {
            vp: mk(tracePathD(PANEL_VP, t.vPlus, FULL_SCALE)),
            vm: mk(tracePathD(PANEL_VM, t.vMinus, FULL_SCALE)),
            out: mk(tracePathD(PANEL_OUT, t.out, FULL_SCALE)),
            s: mk(tracePathD(PANEL_OUT, t.s, FULL_SCALE)),
          }
        : null,
    [t],
  );
  const tk = ticks(WINDOW_MS, TICK_MS);
  const traceTL = S({ x: PANEL_VP.x, y: PANEL_VP.y });
  const traceBR = S({ x: PANEL_VM.x + PANEL_VM.w, y: PANEL_VM.y + PANEL_VM.h });
  const outTL = S({ x: RECEIVER.x - 50, y: RECEIVER.y - 4 });
  const outBR = S({ x: PANEL_OUT.x + PANEL_OUT.w, y: PANEL_OUT.y + PANEL_OUT.h });
  const panelW = PANEL_VP.w * fit.s - 8;
  const roomy = labelW(fullTitles.vp, fs) <= panelW && labelW(fullTitles.vm, fs) <= panelW;
  const titles = roomy ? fullTitles : { vp: PANEL_TITLES_SHORT[st.source].vp + extra, vm: PANEL_TITLES_SHORT[st.source].vm };
  // TIP (12 DU) and RING (12 DU) sit 16 DU apart: the words need room. 8 pt
  // of air × the text scale (it was a fixed 4 with the wider width guess):
  // about 4 pt between TIP and RING at the scale where the words first show
  // (1.25), never run together, and the same choice at every zoom step.
  const trsWords = labelW('RING', 9 * ts) + labelW('TIP', 9 * ts) <= 2 * 16 * fit.s - 8 * ts;
  const outFull = unbal ? 'OUTPUT · s + n (DASHED: s ALONE)' : 'OUTPUT = V+ − V− (DASHED: s ALONE)';
  const outTitle = labelW(outFull, fs) <= panelW ? outFull : unbal ? 'OUT · s + n (DASHED: s)' : 'OUT = V+ − V− (DASHED: s)';
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Group transform={[{ translateX: fit.ox }, { translateY: fit.oy }, { scale: fit.s }]}>
          {[PANEL_VP, PANEL_VM, PANEL_OUT].map((p, k) => (
            <ScopePanel key={k} p={p} />
          ))}
          {paths ? (
            <Group>
              <Path path={paths.vp} style="stroke" strokeWidth={1.3} strokeJoin="round" color={INK.plus} />
              <Path path={paths.vm} style="stroke" strokeWidth={1.3} strokeJoin="round" color={INK.minus} />
              <Path path={paths.s} style="stroke" strokeWidth={1.2} color={INK.s}>
                <DashPathEffect intervals={[3, 3]} />
              </Path>
              <Path path={paths.out} style="stroke" strokeWidth={1.5} strokeJoin="round" color={INK.out} />
            </Group>
          ) : null}
          {tk.map((k) => (
            <Line key={k.ms} p1={vec(k.x, PANEL_OUT.y + PANEL_OUT.h)} p2={vec(k.x, PANEL_OUT.y + PANEL_OUT.h + 3)} color="#7b8088" strokeWidth={1} />
          ))}
          <Receiver />
          <XlrFace />
          <TrsPlug />
          <NoiseIn on={st.noisePct > 0} />
          <Cable unbalanced={unbal} />
        </Group>
      </Canvas>

      {/* panel titles */}
      <TitleLbl x={S(LABEL_AT.panelTitle(PANEL_VP)).x} y={S(LABEL_AT.panelTitle(PANEL_VP)).y} fs={fs} color={INK.plus} width={panelW}>
        {titles.vp}
      </TitleLbl>
      <TitleLbl x={S(LABEL_AT.panelTitle(PANEL_VM)).x} y={S(LABEL_AT.panelTitle(PANEL_VM)).y} fs={fs} color={INK.minus} width={panelW}>
        {titles.vm}
      </TitleLbl>
      <TitleLbl x={S(LABEL_AT.panelTitle(PANEL_OUT)).x} y={S(LABEL_AT.panelTitle(PANEL_OUT)).y} fs={fs} color={INK.out} width={panelW}>
        {outTitle}
      </TitleLbl>
      <Lbl x={S(LABEL_AT.receiver).x} y={S(LABEL_AT.receiver).y} fs={fs} color={INK.print} align="left" width={(PANEL_OUT.x + PANEL_OUT.w - LABEL_AT.receiver.x) * fit.s}>
        {labelW('DIFFERENTIAL RECEIVER', fs) <= (PANEL_OUT.x + PANEL_OUT.w - LABEL_AT.receiver.x) * fit.s ? 'DIFFERENTIAL RECEIVER' : 'DIFF. RECEIVER'}
      </Lbl>
      <Lbl x={S(LABEL_AT.receiverSub).x} y={S(LABEL_AT.receiverSub).y} fs={fs} color={INK.dim} face="mono" align="left" width={(PANEL_OUT.x + PANEL_OUT.w - LABEL_AT.receiver.x) * fit.s}>
        V+ − V−
      </Lbl>
      <Lbl x={S(LABEL_AT.plus).x} y={S(LABEL_AT.plus).y} fs={10 * ts} color={INK.plus} face="mono" width={14 * ts}>
        +
      </Lbl>
      <Lbl x={S(LABEL_AT.minus).x} y={S(LABEL_AT.minus).y} fs={10 * ts} color={INK.minus} face="mono" width={14 * ts}>
        −
      </Lbl>
      {tk.map((k, i) => (
        <Lbl key={k.ms} x={S({ x: k.x, y: AXIS_Y }).x} y={S({ x: k.x, y: AXIS_Y }).y} fs={9 * ts} color={INK.dim} face="mono" width={36 * ts} align={i === tk.length - 1 ? 'right' : 'center'}>
          {i === tk.length - 1 ? `${k.ms} ms` : String(k.ms)}
        </Lbl>
      ))}

      {/* the cable column */}
      {/* The head is centered under the face, so its box may reach no further
          left than the glass's edge (2 pt in): on a phone it then takes two
          lines, "XLR MALE ·" over "PIN SIDE" (the no-break space keeps those
          two words together). Its first letter was cut off at 360 to 393 pt
          wide (pass-1 redo, G-ART1-001). */}
      <Lbl x={S(LABEL_AT.xlrHead).x} y={S(LABEL_AT.xlrHead).y} fs={fs} color={INK.print} width={xlrHeadW(fit)} wrap>
        {`XLR ${XLR_VIEW}`.replace('PIN SIDE', 'PIN\u00a0SIDE')}
      </Lbl>
      {xlrPinNumbers(XLR_PINS, fit.s, 9 * ts).map((n) => {
        const c = S({ x: XLR.cx, y: XLR.cy });
        return (
          <Lbl key={n.pin} x={c.x + n.dx} y={c.y + n.dy + MONO_DIGIT.lblY * 9 * ts} fs={9 * ts} color={n.pin === 1 ? INK.dim : n.pin === 2 ? INK.plus : INK.minus} face="mono" width={14 * ts}>
            {String(n.pin)}
          </Lbl>
        );
      })}
      <Lbl x={S(LABEL_AT.shell).x} y={S(LABEL_AT.shell).y} fs={9 * ts} color={INK.dim} align="left" width={40 * ts}>
        SHELL
      </Lbl>
      {/* TIP · RING · SLEEVE run together under a small plug: then the
          letters T · R · S (the KEY reads "TRS plug: tip, ring, sleeve"). */}
      <Lbl x={S(LABEL_AT.tip).x} y={S(LABEL_AT.tip).y} fs={9 * ts} color={INK.plus} width={28 * ts}>
        {trsWords ? 'TIP' : 'T'}
      </Lbl>
      <Lbl x={S(LABEL_AT.ring).x} y={S(LABEL_AT.ring).y} fs={9 * ts} color={INK.minus} width={28 * ts}>
        {trsWords ? 'RING' : 'R'}
      </Lbl>
      <Lbl x={S(LABEL_AT.sleeve).x} y={S(LABEL_AT.sleeve).y} fs={9 * ts} color={INK.dim} width={40 * ts}>
        {trsWords ? 'SLEEVE' : 'S'}
      </Lbl>
      <Lbl x={S(LABEL_AT.noise).x} y={S(LABEL_AT.noise).y} fs={fs} color={INK.noise} width={90 * fit.s + 10}>
        {st.noisePct > 0 ? (labelW('n · NOISE ARRIVES', fs) <= 90 * fit.s + 10 ? 'n · NOISE ARRIVES' : 'n · NOISE IN') : 'n · NO NOISE'}
      </Lbl>
      <Lbl x={S(LABEL_AT.shield).x} y={S(LABEL_AT.shield).y} fs={9 * ts} color={INK.amber} width={CABLE.w * fit.s + 10}>
        SHIELD
      </Lbl>
      <Lbl x={S(LABEL_AT.pair).x} y={S(LABEL_AT.pair).y} fs={9 * ts} color={INK.print} width={CABLE.w * fit.s + 14}>
        {unbal ? 'ONE CONDUCTOR' : 'TWISTED PAIR'}
      </Lbl>
      {!t ? (
        <View style={[styles.refused, { left: traceTL.x, top: traceTL.y }]}>
          <Text allowFontScaling={false} style={[styles.refusedText, { fontSize: 10 * ts }]}>NO TRACE · these settings were refused</Text>
        </View>
      ) : null}

      {/* named spots for the walk */}
      <WalkAnchor id="ge.06.traces" style={[styles.spot, { left: traceTL.x, top: traceTL.y, width: traceBR.x - traceTL.x, height: traceBR.y - traceTL.y }]}>
        <View />
      </WalkAnchor>
      <WalkAnchor id="ge.06.output" style={[styles.spot, { left: outTL.x, top: outTL.y, width: outBR.x - outTL.x, height: outBR.y - outTL.y }]}>
        <View />
      </WalkAnchor>
    </View>
  );
}

/* ── parts ───────────────────────────────────────────────────────────────── */

function ScopePanel({ p }: { p: R }) {
  return (
    <Group>
      {/* the scope's screen: bezel, glass, graticule (one division per time tick) */}
      <ScopeGlass x={p.x} y={p.y} w={p.w} h={p.h} r={3} divX={WINDOW_MS / TICK_MS} divY={4} bezel={1.8} />
      <Line p1={vec(p.x, valueY(p, 0, FULL_SCALE))} p2={vec(p.x + p.w, valueY(p, 0, FULL_SCALE))} color="rgba(235,235,240,0.35)" strokeWidth={0.6}>
        <DashPathEffect intervals={[2, 2]} />
      </Line>
    </Group>
  );
}

function Receiver() {
  const r = RECEIVER;
  const tri = mk(`M${r.x} ${r.y} L${r.x + r.w} ${r.y + r.h / 2} L${r.x} ${r.y + r.h} Z`);
  return (
    <Group>
      <Path path={mk(polyD(LEADS.plus))} style="stroke" strokeWidth={1.4} color={INK.plus} />
      <Path path={mk(polyD(LEADS.minus))} style="stroke" strokeWidth={1.4} color={INK.minus} />
      <Path path={mk(polyD(LEADS.out))} style="stroke" strokeWidth={1.4} color={INK.out} />
      <Path path={mk(`M296 ${PANEL_OUT.y - 7} L300 ${PANEL_OUT.y - 1} L304 ${PANEL_OUT.y - 7}`)} style="stroke" strokeWidth={1.4} color={INK.out} />
      {/* the amplifier block: a soft shadow, a lit face, a crisp outline */}
      <Group transform={[{ translateX: 1.2 }, { translateY: 2 }]}>
        <Path path={tri} color="rgba(0,0,0,0.6)">
          <BlurMask blur={2} style="normal" />
        </Path>
      </Group>
      <Path path={tri}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.6, r.y + r.h)} colors={['#2e333b', '#1a1d22', '#121418']} />
      </Path>
      <Path path={mk(`M${r.x + 1.2} ${r.y + r.h - 3} L${r.x + 1.2} ${r.y + 2.4} L${r.x + r.w - 4} ${r.y + r.h / 2 - 1.4}`)} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.22)" />
      <Path path={tri} style="stroke" strokeWidth={1.3} strokeJoin="round" color="#d7dae0" />
      {/* its input and output pins */}
      {[RX_IN.plus, RX_IN.minus, RX_OUT].map((q, i) => (
        <Circle key={i} cx={q.x} cy={q.y} r={1.3} color="#e9eaee" />
      ))}
    </Group>
  );
}

function XlrFace() {
  const x = XLR;
  return (
    <Group>
      {/* the metal shell (NOT pin 1): a turned nickel sleeve, lit upper left */}
      <Circle cx={x.cx + 1.4} cy={x.cy + 2.2} r={x.r} color="rgba(0,0,0,0.6)">
        <BlurMask blur={2.6} style="normal" />
      </Circle>
      <Circle cx={x.cx} cy={x.cy} r={x.r}>
        <LinearGradient start={vec(x.cx - x.r, x.cy - x.r)} end={vec(x.cx + x.r, x.cy + x.r)} colors={['#f3f5f8', '#b9bdc5', '#8d9199', '#5d6168']} />
      </Circle>
      <Circle cx={x.cx} cy={x.cy} r={x.r - 0.6} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.6)" />
      <Circle cx={x.cx} cy={x.cy} r={x.r - 2.6} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.35)" />
      <Circle cx={x.cx} cy={x.cy} r={x.r} style="stroke" strokeWidth={0.6} color="#2a2c31" />
      {/* the insulating insert, set back inside the shell */}
      <Circle cx={x.cx} cy={x.cy} r={x.r - 4}>
        <RadialGradient c={vec(x.cx + 3, x.cy + 4)} r={x.r} colors={['#26292e', '#1c1e22', '#101114']} />
      </Circle>
      <Circle cx={x.cx} cy={x.cy} r={x.r - 4} style="stroke" strokeWidth={1.2} color="rgba(0,0,0,0.75)" />
      {/* the latch key slot at the top of the shell */}
      <Rect x={x.cx - 3} y={x.cy - x.r - 0.5} width={6} height={5} color="#0b0c0f" />
      <Line p1={vec(x.cx - 3, x.cy - x.r + 4.5)} p2={vec(x.cx + 3, x.cy - x.r + 4.5)} color="rgba(255,255,255,0.3)" strokeWidth={0.5} />
      {XLR_PINS.map((p) => {
        const c = xlrPin(p.x, p.y);
        return (
          <Group key={p.pin}>
            {/* each pin stands in a molded collar; gold-plated, lit upper left */}
            <RoundRecess cx={c.x} cy={c.y} r={XLR_PIN_R + 1.1} />
            <Circle cx={c.x + 0.6} cy={c.y + 0.9} r={XLR_PIN_R} color="rgba(0,0,0,0.6)" />
            <Circle cx={c.x} cy={c.y} r={XLR_PIN_R}>
              <RadialGradient c={vec(c.x - 1.2, c.y - 1.3)} r={XLR_PIN_R * 1.6} colors={['#fff6d8', '#e9c46a', '#a8823f']} />
            </Circle>
            <Circle cx={c.x} cy={c.y} r={XLR_PIN_R} style="stroke" strokeWidth={0.6} color={p.pin === 2 ? INK.plus : p.pin === 3 ? INK.minus : '#7b8088'} />
          </Group>
        );
      })}
    </Group>
  );
}

function TrsPlug() {
  const t = TRS;
  const metal = [...MAT.chrome];
  const ins = ['#3a3d44', '#0b0c0e', '#1c1e22'];
  return (
    <Group>
      <Shadow x={t.tip.x} y={t.y - 3} w={t.body.x + t.body.w - t.tip.x} h={t.h + 6} r={4} blur={2.2} dx={1} dy={1.8} />
      {/* the molded body with its grip ribs, then the strain relief */}
      <RoundedRect x={t.body.x} y={t.y - 3} width={t.body.w} height={t.h + 6} r={3}>
        <LinearGradient start={vec(0, t.y - 3)} end={vec(0, t.y + t.h + 3)} colors={[...MAT.plastic]} />
      </RoundedRect>
      {[0.3, 0.45, 0.6, 0.75].map((f) => (
        <Line key={f} p1={vec(t.body.x + t.body.w * f, t.y - 2)} p2={vec(t.body.x + t.body.w * f, t.y + t.h + 2)} color="rgba(0,0,0,0.6)" strokeWidth={0.8} />
      ))}
      <Line p1={vec(t.body.x + 2, t.y - 2.2)} p2={vec(t.body.x + t.body.w - 2, t.y - 2.2)} color="rgba(255,255,255,0.22)" strokeWidth={0.7} />
      <Rect x={t.sleeve.x} y={t.y} width={t.sleeve.w} height={t.h}>
        <LinearGradient start={vec(0, t.y)} end={vec(0, t.y + t.h)} colors={metal} />
      </Rect>
      <Rect x={t.ring.x + t.ring.w} y={t.y + 1} width={t.insulator} height={t.h - 2}>
        <LinearGradient start={vec(0, t.y)} end={vec(0, t.y + t.h)} colors={ins} />
      </Rect>
      <Rect x={t.ring.x} y={t.y} width={t.ring.w} height={t.h}>
        <LinearGradient start={vec(0, t.y)} end={vec(0, t.y + t.h)} colors={metal} />
      </Rect>
      <Rect x={t.tip.x + t.tip.w} y={t.y + 1} width={t.insulator} height={t.h - 2}>
        <LinearGradient start={vec(0, t.y)} end={vec(0, t.y + t.h)} colors={ins} />
      </Rect>
      <RoundedRect x={t.tip.x} y={t.y} width={t.tip.w} height={t.h} r={5}>
        <LinearGradient start={vec(0, t.y)} end={vec(0, t.y + t.h)} colors={metal} />
      </RoundedRect>
      {/* the metal parts' outlines */}
      {[[t.sleeve.x, t.sleeve.w], [t.ring.x, t.ring.w]].map(([x, w]) => (
        <Rect key={x} x={x} y={t.y} width={w} height={t.h} style="stroke" strokeWidth={0.4} color="#2a2c31" />
      ))}
      <RoundedRect x={t.tip.x} y={t.y} width={t.tip.w} height={t.h} r={5} style="stroke" strokeWidth={0.4} color="#2a2c31" />
    </Group>
  );
}

function NoiseIn({ on }: { on: boolean }) {
  const n = NOISE_AT;
  return (
    <Group opacity={on ? 1 : 0.35}>
      {[-22, 0, 22].map((dx) => (
        <Group key={dx}>
          <Path path={mk(`M${n.x + dx} ${n.y} l3 5 l-4 4 l3 5 l-4 4 l2 5`)} style="stroke" strokeWidth={3} strokeJoin="round" color={INK.noise} opacity={0.25}>
            <BlurMask blur={1.6} style="normal" />
          </Path>
          <Path path={mk(`M${n.x + dx} ${n.y} l3 5 l-4 4 l3 5 l-4 4 l2 5`)} style="stroke" strokeWidth={1.3} strokeJoin="round" color={INK.noise} />
        </Group>
      ))}
    </Group>
  );
}

function Cable({ unbalanced }: { unbalanced: boolean }) {
  const c = CABLE;
  const a = useMemo(() => mk(strandPathD(0, 3)), []);
  const b = useMemo(() => mk(strandPathD(1, 3)), []);
  const strand = (p: ReturnType<typeof mk>, ink: string) => (
    <Group>
      <Path path={p} style="stroke" strokeWidth={2.8} strokeCap="round" color="#050506" />
      <Path path={p} style="stroke" strokeWidth={2} strokeCap="round" color={ink} />
      <Group transform={[{ translateX: -0.2 }, { translateY: -0.5 }]}>
        <Path path={p} style="stroke" strokeWidth={0.5} strokeCap="round" color="rgba(255,255,255,0.55)" />
      </Group>
    </Group>
  );
  return (
    <Group>
      {/* the cable cut open: its jacket's ends, the braid shield as a tube,
          the conductors drawn inside it */}
      <Shadow x={c.x} y={c.y} w={c.w} h={c.h} r={c.h / 2} blur={2.4} dx={1} dy={1.8} />
      <RoundedRect x={c.x} y={c.y} width={c.w} height={c.h} r={c.h / 2} color="#2e2a22" />
      <BraidTube x0={c.x + c.h / 2} x1={c.x + c.w - c.h / 2} y={c.y + c.h / 2} h={c.h - 2} />
      <Group opacity={0.55}>
        <RoundedRect x={c.x + 4} y={c.y + 4} width={c.w - 8} height={c.h - 8} r={(c.h - 8) / 2} color="#0e0f12" />
      </Group>
      <RoundedRect x={c.x} y={c.y} width={c.w} height={c.h} r={c.h / 2} style="stroke" strokeWidth={0.8} color="#8a7444" />
      {unbalanced ? (
        <Group>
          <Line p1={vec(c.x + 3, c.y + c.h / 2)} p2={vec(c.x + c.w - 3, c.y + c.h / 2)} color="#050506" strokeWidth={3} strokeCap="round" />
          <Line p1={vec(c.x + 3, c.y + c.h / 2)} p2={vec(c.x + c.w - 3, c.y + c.h / 2)} color={INK.plus} strokeWidth={2.2} strokeCap="round" />
        </Group>
      ) : (
        <Group>
          {strand(a, INK.plus)}
          {strand(b, INK.minus)}
        </Group>
      )}
    </Group>
  );
}

/* ── the KEY's symbols (design 24 × 12) ──────────────────────────────────── */

function Swatch({ i, r }: { i: number; r: KR }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  const sine = (ink: string, dashed = false) => {
    let d = '';
    for (let j = 0; j <= 24; j++) d += `${j ? 'L' : 'M'}${j} ${(6 - 4 * Math.sin((j / 24) * 2 * Math.PI)).toFixed(2)} `;
    return (
      <Group transform={t}>
        <Path path={mk(d)} style="stroke" strokeWidth={1.2} color={ink}>
          {dashed ? <DashPathEffect intervals={[2, 2]} /> : null}
        </Path>
      </Group>
    );
  };
  switch (KEY_SYMBOLS[i]) {
    case 's':
    case 'n':
      return null; // the letter itself is the symbol (drawn as text)
    case 'vplus':
      return sine(INK.plus);
    case 'vminus':
      return (
        <Group transform={t}>
          <Path path={mk('M0 6 L3 3 L6 9 L9 2 L12 8 L15 4 L18 9 L21 3 L24 6')} style="stroke" strokeWidth={1.1} color={INK.minus} />
        </Group>
      );
    case 'shield':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={3} width={22} height={6} r={3} color="#2e2a22" />
          <Path path={mk('M3 3.5 L6 8.5 M6 3.5 L3 8.5 M9 3.5 L12 8.5 M12 3.5 L9 8.5 M15 3.5 L18 8.5 M18 3.5 L15 8.5')} style="stroke" strokeWidth={0.6} color="#d9b36a" />
        </Group>
      );
    case 'receiver':
      return (
        <Group transform={t}>
          <Path path={mk('M7 1 L19 6 L7 11 Z')} style="stroke" strokeWidth={1} color="#d7dae0" />
          <Line p1={vec(1, 3.5)} p2={vec(7, 3.5)} color={INK.plus} strokeWidth={0.9} />
          <Line p1={vec(1, 8.5)} p2={vec(7, 8.5)} color={INK.minus} strokeWidth={0.9} />
          <Line p1={vec(19, 6)} p2={vec(24, 6)} color={INK.out} strokeWidth={0.9} />
        </Group>
      );
    case 'output':
      return sine(INK.out);
    case 'twisted':
      return (
        <Group transform={t}>
          <Path path={mk('M0 6 C3 2 5 2 6 6 C7 10 9 10 12 6 C15 2 17 2 18 6 C19 10 21 10 24 6')} style="stroke" strokeWidth={1.1} color={INK.plus} />
          <Path path={mk('M0 6 C3 10 5 10 6 6 C7 2 9 2 12 6 C15 10 17 10 18 6 C19 2 21 2 24 6')} style="stroke" strokeWidth={1.1} color={INK.minus} />
        </Group>
      );
    case 'xlr':
      return (
        <Group transform={t}>
          <Circle cx={12} cy={6} r={5.6} color="#9ea2aa" />
          <Circle cx={12} cy={6} r={4.4} color="#1c1e22" />
          {XLR_PINS.map((p) => (
            <Circle key={p.pin} cx={6.4 + p.x * 11.2} cy={0.4 + p.y * 11.2} r={1} color="#e0c27a" />
          ))}
        </Group>
      );
    case 'trs':
      return (
        <Group transform={t}>
          <RoundedRect x={0.5} y={4} width={5} height={4} r={2} color="#c9ccd2" />
          <Rect x={7} y={4} width={5} height={4} color="#c9ccd2" />
          <Rect x={13.5} y={4} width={7} height={4} color="#c9ccd2" />
          <Rect x={20.5} y={3} width={3.5} height={6} color="#2a2d33" />
        </Group>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  refused: { position: 'absolute', paddingHorizontal: 6, paddingVertical: 3, backgroundColor: 'rgba(40,10,8,0.9)', borderRadius: 4 },
  titleBack: { position: 'absolute', paddingHorizontal: 3, borderRadius: 3, backgroundColor: 'rgba(11,12,15,0.6)' },
  refusedText: { color: '#ffd0a6', fontFamily: fonts.barlowMedium },
});
