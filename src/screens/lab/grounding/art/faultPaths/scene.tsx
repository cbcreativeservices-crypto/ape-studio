/**
 * Lesson 4 fault paths — HOW IT LOOKS AND MOVES (charter §2 layer 3). The
 * Rack Unit's stage for Lesson 4: the drawing over its KEY, both inside the
 * pinned display and in FULL SCREEN (a drawing always carries its key).
 *
 *   POWER — a grounded SOURCE (the N–PE bond an abstract box inside it, never
 *     at the equipment), a BREAKER / FUSE on L, the L / N / PE conductors
 *     labeled in words at both ends (never color alone), and the DEVICE. The
 *     case comes from the engine (evaluateFaultScenario → model pictureFor):
 *     NORMAL arrows ride L → load → N in every case; FAULT (PE INTACT) adds
 *     the fault arrows through the chassis and PE BACK TO THE SOURCE; PE
 *     MISSING draws PE broken, the chassis marked "MAY BE LIVE" and the
 *     STOP WORK plate on it (no touch simulation, no number); CLASS II draws
 *     an insulated enclosure with no PE run to it.
 *   SIGNAL PANEL — separate: a cable's braid SHIELD around its two signal
 *     wires, and a device CHASSIS holding its circuit with a SIGNAL REF mark.
 *
 * Arrows move under the decorative gate (useDecorativeMotion: reduced
 * motion or Low-Light → still arrows, same places) and stop when the screen
 * loses focus; the gates are read OUTSIDE the Skia Canvas (Skia's renderer
 * does not carry React context into the canvas). They show the path, not a
 * fixed direction: AC reverses.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useDecorativeMotion } from '../../../../../features/settings/decorativeMotion';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { stageSplit, type Rect as KR } from '../keyStripA/geometry';
import { keyLineW } from '../sharedB/textWidth';
import { KeyStripA } from '../keyStripA/scene';
import { Body, BraidTube, MAT, Recess, Screw, Shadow, Vents } from '../sharedB/finish';
import { KEY_SYMBOLS, keyHere, type FaultPicture } from './model';
import {
  BOARD,
  BOX,
  BOND,
  BRAID,
  BREAKER,
  DEVICE,
  DEV_TERM,
  FAULT_AT,
  LABEL_AT,
  LOAD,
  PANEL,
  PANEL_DEVICE,
  PE_BREAK,
  PE_STOP_CLASS2,
  ROW,
  SIGNAL_REF,
  SIGNAL_WIRES,
  SOURCE,
  SRC_TERM,
  WINDING,
  WIRES,
  arrowCount,
  faultPath,
  fitBox,
  hiddenAt,
  normalPath,
  pointAlong,
  polyD,
  toScreen,
  type FlowPath,
  type Pt,
} from './geometry';

const INK = {
  glass: '#0b0c0f',
  print: '#e9eaee',
  dim: '#a6a8b0',
  amber: colors.amber,
  blue: '#6fa8ff',
  fault: '#ff8a3d',
  red: '#ff6b5e',
};
/** Conductor inks. The words L / N / PE are printed on every run; the inks
 *  only help tell the lines apart (wire colors vary by country). */
const WIRE_INK = { L: '#b9774a', N: '#8fb3dc', PE: '#7fc46a' } as const;

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

export type FaultStageState = {
  picture: FaultPicture;
  /** The lesson's figure.key, in order. */
  keyItems: readonly string[];
  /** The STOP WORK plate's words (from the lesson's pe_missing alert). */
  stopHead: string;
  stopLine: string;
  /** The words a screen reader hears for the picture now. */
  summary: string;
};

export function FaultPathsStage({ w, h, st }: { w: number; h: number; st: FaultStageState }) {
  const ts = useStageTextScale();
  // On a short phone glass the key scrolls sooner, so the picture keeps
  // three quarters of its design height and its 9 pt words have room.
  const L = useMemo(() => stageSplit(w, h, ts, st.keyItems.length, st.keyItems, Math.round(BOX.h * 0.75), keyLineW), [w, h, ts, st.keyItems]);
  // The motion gates are read HERE, outside every Canvas.
  const decorative = useDecorativeMotion();
  const focused = useIsFocused();
  const p = st.picture;
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <View accessible accessibilityRole="image" accessibilityLabel={st.summary} style={{ width: w, height: L.scene.h }}>
        <PathsScene w={w} h={L.scene.h} ts={ts} st={st} run={decorative && focused} />
      </View>
      <WalkAnchor id="ge.04.key" style={{ width: w, height: L.key.shown }}>
        <KeyStripA
          w={w}
          layout={L.layout}
          shown={L.key.shown}
          ts={ts}
          items={st.keyItems}
          swatch={(i, r) => <Swatch i={i} r={r} />}
          here={(i) => keyHere(KEY_SYMBOLS[i], p)}
          note="DIM LINES: NOT IN THIS CASE"
        />
      </WalkAnchor>
    </View>
  );
}

/* ── words over the canvas ───────────────────────────────────────────────── */

/** A label's printed width (pt), estimated on the safe side. */
const labelW = (text: string, fs: number, face: 'label' | 'mono' | 'body'): number => text.length * fs * (face === 'mono' ? 0.62 : 0.55) + (face === 'label' ? text.length * 0.5 : 0);

function Lbl({ x, y, fs, color, children, face = 'label', align = 'center', width: width0 = 120, wrap = false }: { x: number; y: number; fs: number; color: string; children: string; face?: 'label' | 'mono' | 'body'; align?: 'center' | 'left' | 'right'; width?: number; wrap?: boolean }) {
  const family = face === 'mono' ? fonts.mono : face === 'body' ? fonts.barlowMedium : fonts.oswaldMedium;
  const need = labelW(children, fs, face);
  // A label that cannot fit its box at this scale: `wrap` labels take a
  // second line ABOVE their spot; the others get the width they need
  // (centered labels grow both ways) — never cut off (browser check 2026-11-29).
  const two = wrap && need > width0;
  const width = two ? width0 : Math.max(width0, need);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  return (
    <Text allowFontScaling={false} {...(two ? { numberOfLines: 2 } : fitValue(fs))} style={{ position: 'absolute', left, top: y - fs * 0.72 - (two ? fs * 1.35 : 0), width, textAlign: align, color, fontFamily: family, fontSize: fs, lineHeight: fs * 1.35, letterSpacing: face === 'label' ? 0.5 : 0 }}>
      {children}
    </Text>
  );
}

/* ── the scene ───────────────────────────────────────────────────────────── */

function PathsScene({ w, h, ts, st, run }: { w: number; h: number; ts: number; st: FaultStageState; run: boolean }) {
  const fit = useMemo(() => fitBox({ x: 0, y: 0, w, h }, 5 * ts), [w, h, ts]);
  const S = (q: Pt) => toScreen(fit, q);
  const p = st.picture;
  const fs = 10 * ts;
  const small = 9.5 * ts;
  const powerTop = S({ x: 0, y: 0 });
  const powerBot = S({ x: 340, y: 150 });
  const panelTop = S({ x: PANEL.x, y: PANEL.y });
  const panelBot = S({ x: PANEL.x + PANEL.w, y: PANEL.y + PANEL.h });
  const devTL = S({ x: DEVICE.x, y: DEVICE.y });
  const devBR = S({ x: DEVICE.x + DEVICE.w, y: DEVICE.y + DEVICE.h });
  const plate = LABEL_AT.stopPlate;
  const plTL = S({ x: plate.x, y: plate.y });
  // The plate may use the glass's free margin right of the chassis, so its
  // words stay on the chassis instead of running down over the signal panel.
  const plW = Math.max(plate.w * fit.s, Math.min(w - 4 - plTL.x, 150 * ts));
  const plH = plate.h * fit.s;
  // The chassis's own words (the bezel's CHASSIS cell reads the same). The
  // STOP WORK plate sits over the place they are printed, so while the plate
  // is up they are its first line, in the same red, and the label under the
  // plate is not drawn twice (pass-1 redo, G-ART1-002).
  const chassisWords = p.device === 'class1' ? (p.chassisLive ? `CHASSIS · ${p.chassisLive.word}` : 'CHASSIS (METAL)') : 'CLASS II · INSULATED';
  const chassisOnPlate = p.stopWork && p.device === 'class1' && p.chassisLive != null;
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Group transform={[{ translateX: fit.ox }, { translateY: fit.oy }, { scale: fit.s }]}>
          <SourceBox />
          <Conductors pe={p.pe} />
          <Breaker />
          {p.device === 'class1' ? <ChassisDevice live={p.chassisMayBeLive} tint={p.chassisLive?.tint} /> : <Class2Device />}
          {p.faultMark ? <FaultMark /> : null}
          <FlowArrows path="normal" run={run} color={INK.blue} phase0={0} />
          {p.faultArrows ? <FlowArrows path="fault" run={run} color={INK.fault} phase0={0.5} /> : null}
          <SignalPanel />
        </Group>
      </Canvas>

      {/* the drawing's words, from the same anchors */}
      <Lbl x={S(LABEL_AT.source).x} y={S(LABEL_AT.source).y} fs={fs} color={INK.print} width={SOURCE.w * fit.s}>
        SOURCE
      </Lbl>
      <Lbl x={S(LABEL_AT.bond).x} y={S(LABEL_AT.bond).y} fs={small} color={INK.amber} width={BOND.w * fit.s - 2}>
        N–PE BOND
      </Lbl>
      <Lbl x={S(LABEL_AT.breaker).x} y={S(LABEL_AT.breaker).y} fs={small} color={INK.print} width={96 * fit.s}>
        BREAKER / FUSE
      </Lbl>
      {(['L', 'N', 'PE'] as const).map((c) => (
        <Lbl key={`n${c}`} x={S(LABEL_AT.condNear[c]).x} y={S(LABEL_AT.condNear[c]).y} fs={fs} color={WIRE_INK[c]} face="mono" width={26 * ts}>
          {c}
        </Lbl>
      ))}
      {(['L', 'N', 'PE'] as const)
        .filter((c) => !(c === 'PE' && p.pe === 'none'))
        .map((c) => (
          <Lbl key={`m${c}`} x={S(LABEL_AT.cond[c]).x} y={S(LABEL_AT.cond[c]).y} fs={fs} color={WIRE_INK[c]} face="mono" width={40 * ts}>
            {c}
          </Lbl>
        ))}
      <Lbl x={S(LABEL_AT.load).x} y={S(LABEL_AT.load).y} fs={small} color={INK.print} align="right" width={50 * fit.s + 10}>
        LOAD
      </Lbl>
      {/* While the STOP WORK plate is up it covers this spot: the plate's own
          first line then carries these words (pass-1 redo, G-ART1-002). */}
      {chassisOnPlate ? null : (
        <Lbl x={S(LABEL_AT.device).x} y={S(LABEL_AT.device).y} fs={small} color={p.device === 'class1' ? (p.chassisLive?.tint ?? INK.print) : INK.dim} width={DEVICE.w * fit.s - 4} wrap>
          {chassisWords}
        </Lbl>
      )}
      {p.faultMark ? (
        <Lbl x={S(LABEL_AT.fault).x} y={S(LABEL_AT.fault).y} fs={small} color={INK.fault} align="left" width={60 * fit.s}>
          FAULT
        </Lbl>
      ) : null}
      {p.pe === 'broken' ? (
        <Lbl x={S({ x: DEVICE.x - 3, y: 0 }).x} y={S(LABEL_AT.peBreak).y} fs={small} color={INK.red} align="right" width={70 * ts}>
          PE BROKEN
        </Lbl>
      ) : null}
      {p.pe === 'none' ? (
        <Lbl x={S({ x: DEVICE.x - 3, y: 0 }).x} y={S(LABEL_AT.peStop).y} fs={small} color={INK.dim} align="right" width={(DEVICE.x - PE_STOP_CLASS2) * fit.s + 30}>
          NO PE TO THIS DEVICE
        </Lbl>
      ) : null}
      <Lbl x={S(LABEL_AT.panelTitle).x} y={S(LABEL_AT.panelTitle).y} fs={small} color={INK.dim} align="left" width={210 * fit.s}>
        SIGNAL CABLE PANEL (SEPARATE)
      </Lbl>
      <Lbl x={S(LABEL_AT.braid).x} y={S(LABEL_AT.braid).y} fs={small} color={INK.amber} width={BRAID.w * fit.s}>
        SHIELD (BRAID)
      </Lbl>
      <Lbl x={S(LABEL_AT.wires).x} y={S(LABEL_AT.wires).y} fs={small} color={INK.print} align="left" width={150 * fit.s}>
        TWO SIGNAL WIRES
      </Lbl>
      <Lbl x={S(LABEL_AT.panelDevice).x} y={S(LABEL_AT.panelDevice).y} fs={small} color={INK.print} width={PANEL_DEVICE.w * fit.s}>
        CHASSIS
      </Lbl>
      <Lbl x={S(LABEL_AT.signalRef).x} y={S(LABEL_AT.signalRef).y} fs={small} color="#9fd0ff" align="left" width={(PANEL_DEVICE.x + PANEL_DEVICE.w - BOARD.x) * fit.s}>
        SIGNAL REF
      </Lbl>

      {/* named spots for the walk: the power paths, the signal panel, and the
          chassis where the STOP WORK alert appears */}
      <WalkAnchor id="ge.04.paths" style={[styles.spot, { left: powerTop.x, top: powerTop.y, width: powerBot.x - powerTop.x, height: powerBot.y - powerTop.y }]}>
        <View />
      </WalkAnchor>
      <WalkAnchor id="ge.04.shield_panel" style={[styles.spot, { left: panelTop.x, top: panelTop.y, width: panelBot.x - panelTop.x, height: panelBot.y - panelTop.y }]}>
        <View />
      </WalkAnchor>
      <WalkAnchor id="ge.04.alert" style={[styles.spot, { left: devTL.x, top: devTL.y, width: devBR.x - devTL.x, height: devBR.y - devTL.y }]}>
        {p.stopWork ? (
          <View style={[styles.plate, { left: plTL.x - devTL.x, top: plTL.y - devTL.y, width: plW, minHeight: plH, padding: 3 * ts, borderRadius: 5 * ts }]} accessibilityLiveRegion="assertive">
            {chassisOnPlate ? (
              <Text allowFontScaling={false} {...fitValue(9.5 * ts)} style={[styles.plateChassis, { color: p.chassisLive?.tint, fontSize: 9.5 * ts, lineHeight: 12 * ts }]}>
                {chassisWords}
              </Text>
            ) : null}
            <StopHead ts={ts} run={run} text={st.stopHead} />
            <Text allowFontScaling={false} style={[styles.plateText, { fontSize: 9.5 * ts, lineHeight: 12 * ts }]}>{st.stopLine}</Text>
          </View>
        ) : (
          <View />
        )}
      </WalkAnchor>
    </View>
  );
}

/** The plate's heading: its ⚠ breathes under the decorative gate (still
 *  under reduced motion / Low-Light and out of focus — `run`). */
function StopHead({ ts, run, text }: { ts: number; run: boolean; text: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!run) {
      setOn(true);
      return undefined;
    }
    // A slow blink of the sign only (never over the drawing's symbols).
    const t = setInterval(() => setOn((v) => !v), 700);
    return () => clearInterval(t);
  }, [run]);
  return (
    <Text allowFontScaling={false} {...fitValue(10.5 * ts)} style={[styles.plateHead, { fontSize: 10.5 * ts, lineHeight: 13 * ts }]}>
      <Text allowFontScaling={false} style={{ opacity: on ? 1 : 0.35 }}>⚠ </Text>
      {text}
    </Text>
  );
}

/* ── parts ───────────────────────────────────────────────────────────────── */

function SourceBox() {
  const s = SOURCE;
  const wd = WINDING;
  return (
    <Group>
      {/* the source's steel cabinet: shaded body, corner screws, a vent row
          along its foot (the inside is drawn as a cutaway) */}
      <Body x={s.x} y={s.y} w={s.w} h={s.h} r={4} ramp={['#353a42', '#22262c', '#181a1f', '#121418']} />
      <RoundedRect x={s.x + 3} y={s.y + 3} width={s.w - 6} height={s.h - 6} r={2.6}>
        <LinearGradient start={vec(0, s.y)} end={vec(0, s.y + s.h)} colors={['#101216', '#16191d']} />
      </RoundedRect>
      <RoundedRect x={s.x + 3} y={s.y + 3} width={s.w - 6} height={s.h - 6} r={2.6} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.8)" />
      {[[s.x + 3.4, s.y + 3.4], [s.x + s.w - 3.4, s.y + 3.4], [s.x + 3.4, s.y + s.h - 3.4], [s.x + s.w - 3.4, s.y + s.h - 3.4]].map(([x, y]) => (
        <Screw key={`${x}-${y}`} x={x} y={y} r={1.4} />
      ))}
      <Vents x={s.x + 10} y={s.y + s.h - 8} w={s.w - 24} h={4} n={8} />
      {/* internal links: winding to L and N, N to the bond, the bond to PE */}
      <Wire pts={WIRES.SRC_L} ink={WIRE_INK.L} width={1.8} />
      <Wire pts={WIRES.SRC_N} ink={WIRE_INK.N} width={1.8} />
      <Wire pts={WIRES.BOND_N} ink={WIRE_INK.N} width={1.8} />
      <Wire pts={WIRES.BOND_PE} ink={WIRE_INK.PE} width={1.8} />
      {/* the generator symbol */}
      <Circle cx={wd.cx + 0.6} cy={wd.cy + 1} r={wd.r} color="rgba(0,0,0,0.6)" />
      <Circle cx={wd.cx} cy={wd.cy} r={wd.r}>
        <LinearGradient start={vec(wd.cx - wd.r, wd.cy - wd.r)} end={vec(wd.cx + wd.r, wd.cy + wd.r)} colors={['#20242a', '#121418']} />
      </Circle>
      <Circle cx={wd.cx} cy={wd.cy} r={wd.r} style="stroke" strokeWidth={1.4} color="#d7dae0" />
      <Path path={mk(`M${wd.cx - 6} ${wd.cy} q3 -5 6 0 t6 0`)} style="stroke" strokeWidth={1.4} strokeCap="round" color="#d7dae0" />
      {/* the abstract N–PE bond: a box, never a wiring detail */}
      <RoundedRect x={BOND.x} y={BOND.y} width={BOND.w} height={BOND.h} r={3} color="rgba(255,198,77,0.12)" />
      <RoundedRect x={BOND.x} y={BOND.y} width={BOND.w} height={BOND.h} r={3} style="stroke" strokeWidth={1.1} color="rgba(255,198,77,0.8)">
        <DashPathEffect intervals={[3, 2]} />
      </RoundedRect>
      {/* terminals: a brass stud and nut for each conductor */}
      {(['L', 'N', 'PE'] as const).map((c) => (
        <Group key={c}>
          <Circle cx={SRC_TERM[c].x + 0.4} cy={SRC_TERM[c].y + 0.6} r={3} color="rgba(0,0,0,0.6)" />
          <Circle cx={SRC_TERM[c].x} cy={SRC_TERM[c].y} r={2.8}>
            <LinearGradient start={vec(SRC_TERM[c].x - 2.8, SRC_TERM[c].y - 2.8)} end={vec(SRC_TERM[c].x + 2.8, SRC_TERM[c].y + 2.8)} colors={['#f6e3b0', '#c9a052', '#7d5a1c']} />
          </Circle>
          <Circle cx={SRC_TERM[c].x} cy={SRC_TERM[c].y} r={1.1} color="#3a2808" />
          <Circle cx={SRC_TERM[c].x} cy={SRC_TERM[c].y} r={2.8} style="stroke" strokeWidth={0.35} color="#2a1c06" />
        </Group>
      ))}
    </Group>
  );
}

function Wire({ pts, ink, width = 2.6 }: { pts: readonly Pt[]; ink: string; width?: number }) {
  const p = useMemo(() => mk(polyD(pts)), [pts]);
  return (
    <Group>
      {/* an insulated conductor: dark rim, its ink, a fine sheen lit from the upper left */}
      <Group transform={[{ translateX: 0.6 }, { translateY: 1 }]}>
        <Path path={p} style="stroke" strokeWidth={width + 1} strokeCap="round" strokeJoin="round" color="rgba(0,0,0,0.45)" />
      </Group>
      <Path path={p} style="stroke" strokeWidth={width + 1.2} strokeCap="round" strokeJoin="round" color="#050506" />
      <Path path={p} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" color={ink} />
      <Group transform={[{ translateX: -0.3 }, { translateY: -width * 0.22 }]}>
        <Path path={p} style="stroke" strokeWidth={Math.max(0.4, width * 0.26)} strokeCap="round" strokeJoin="round" color="rgba(255,255,255,0.42)" />
      </Group>
    </Group>
  );
}

function Conductors({ pe }: { pe: FaultPicture['pe'] }) {
  const peRuns: Pt[][] =
    pe === 'intact'
      ? [[SRC_TERM.PE, DEV_TERM.PE]]
      : pe === 'broken'
        ? [
            [SRC_TERM.PE, { x: PE_BREAK.a, y: ROW.PE }],
            [{ x: PE_BREAK.b, y: ROW.PE }, DEV_TERM.PE],
          ]
        : [[SRC_TERM.PE, { x: PE_STOP_CLASS2, y: ROW.PE }]];
  return (
    <Group>
      <Wire pts={WIRES.L} ink={WIRE_INK.L} />
      <Wire pts={WIRES.N} ink={WIRE_INK.N} />
      {peRuns.map((r, i) => (
        <Wire key={i} pts={r} ink={WIRE_INK.PE} />
      ))}
      {pe === 'broken' ? (
        // the cut ends
        <Group>
          {[PE_BREAK.a, PE_BREAK.b].map((x) => (
            <Path key={x} path={mk(`M${x} ${ROW.PE - 4} l${x === PE_BREAK.a ? 3 : -3} 4 l${x === PE_BREAK.a ? -3 : 3} 4`)} style="stroke" strokeWidth={1.4} color={INK.red} />
          ))}
        </Group>
      ) : null}
      {pe === 'none' ? <Line p1={vec(PE_STOP_CLASS2, ROW.PE - 4)} p2={vec(PE_STOP_CLASS2, ROW.PE + 4)} color="#d7dae0" strokeWidth={1.6} /> : null}
    </Group>
  );
}

function Breaker() {
  const b = BREAKER;
  return (
    <Group>
      {/* an inline breaker / fuse holder: molded body, the toggle in its slot */}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={MAT.plastic} />
      <Recess x={b.x + b.w / 2 - 5} y={b.y + 1.8} w={10} h={b.h - 3.6} r={1.2} />
      <RoundedRect x={b.x + b.w / 2 - 4} y={b.y + 2.5} width={5} height={b.h - 5} r={1.2}>
        <LinearGradient start={vec(b.x + b.w / 2 - 4, 0)} end={vec(b.x + b.w / 2 + 1, 0)} colors={['#f2f3f5', '#b9bdc5', '#7d8189']} />
      </RoundedRect>
      <Line p1={vec(b.x + 3, b.y + b.h / 2)} p2={vec(b.x + 8, b.y + b.h / 2)} color="rgba(255,255,255,0.35)" strokeWidth={0.6} />
      <Line p1={vec(b.x + b.w - 8, b.y + b.h / 2)} p2={vec(b.x + b.w - 3, b.y + b.h / 2)} color="rgba(255,255,255,0.35)" strokeWidth={0.6} />
    </Group>
  );
}

/** `tint` = the ink of the chassis words (orange MAY BE LIVE, red MAY STAY LIVE): the dashed outline wears the
 *  same ink, so it changes between the two fault cases with the words under it (audit pass 2 again, G2-A-008). */
function ChassisDevice({ live, tint }: { live: boolean; tint?: string }) {
  const d = DEVICE;
  return (
    <Group>
      {/* a Class I metal chassis, drawn cut away: the steel frame, its screws, the inside */}
      <Body x={d.x} y={d.y} w={d.w} h={d.h} r={3} ramp={['#6a707a', '#4a4f57', '#34383f', '#24272c']} />
      <RoundedRect x={d.x + 4} y={d.y + 4} width={d.w - 8} height={d.h - 8} r={2}>
        <LinearGradient start={vec(0, d.y)} end={vec(0, d.y + d.h)} colors={['#0f1114', '#181a1e']} />
      </RoundedRect>
      <RoundedRect x={d.x + 4} y={d.y + 4} width={d.w - 8} height={d.h - 8} r={2} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.85)" />
      <Line p1={vec(d.x + 6, d.y + d.h - 4.4)} p2={vec(d.x + d.w - 6, d.y + d.h - 4.4)} color="rgba(255,255,255,0.1)" strokeWidth={0.5} />
      {[[d.x + 2, d.y + 2], [d.x + d.w - 2, d.y + 2], [d.x + 2, d.y + d.h - 2], [d.x + d.w - 2, d.y + d.h - 2]].map(([x, y]) => (
        <Screw key={`${x}-${y}`} x={x} y={y} r={1.3} />
      ))}
      <RoundedRect x={d.x} y={d.y} width={d.w} height={d.h} r={3} style="stroke" strokeWidth={live ? 2 : 1} color={live ? (tint ?? INK.red) : 'rgba(255,255,255,0.3)'}>
        {live ? <DashPathEffect intervals={[5, 3]} /> : null}
      </RoundedRect>
      <Inside />
      {/* the PE bond point on the chassis: a ring lug under a screw */}
      <Circle cx={DEV_TERM.PE.x + 5.4} cy={DEV_TERM.PE.y + 0.6} r={3.4} color="rgba(0,0,0,0.6)" />
      <Circle cx={DEV_TERM.PE.x + 5} cy={DEV_TERM.PE.y} r={3.2}>
        <LinearGradient start={vec(DEV_TERM.PE.x + 2, DEV_TERM.PE.y - 3)} end={vec(DEV_TERM.PE.x + 8, DEV_TERM.PE.y + 3)} colors={['#f4f5f7', '#b8bcc4', '#70747c']} />
      </Circle>
      <Screw x={DEV_TERM.PE.x + 5} y={DEV_TERM.PE.y} r={1.7} />
    </Group>
  );
}

function Class2Device() {
  const d = DEVICE;
  return (
    <Group>
      {/* an insulated enclosure: two outlines (double insulation), molded plastic */}
      <Shadow x={d.x} y={d.y} w={d.w} h={d.h} r={8} blur={3.5} dx={1.6} dy={2.6} />
      <RoundedRect x={d.x} y={d.y} width={d.w} height={d.h} r={8}>
        <LinearGradient start={vec(d.x, d.y)} end={vec(d.x + d.w * 0.4, d.y + d.h)} colors={['#2e3238', '#1d2024', '#14161a']} />
      </RoundedRect>
      <RoundedRect x={d.x} y={d.y} width={d.w} height={d.h} r={8} style="stroke" strokeWidth={1.4} color="#a6a8b0" />
      <RoundedRect x={d.x + 4} y={d.y + 4} width={d.w - 8} height={d.h - 8} r={6} style="stroke" strokeWidth={1.2} color="#a6a8b0" />
      <RoundedRect x={d.x + 7} y={d.y + 7} width={d.w - 14} height={d.h - 14} r={4}>
        <LinearGradient start={vec(0, d.y)} end={vec(0, d.y + d.h)} colors={['#101214', '#17191c']} />
      </RoundedRect>
      <Path path={mk(`M${d.x + 8} ${d.y + 1.2} L${d.x + d.w - 8} ${d.y + 1.2}`)} style="stroke" strokeWidth={0.8} color="rgba(255,255,255,0.2)" />
      <Inside />
      {/* the double-insulation mark: a square inside a square */}
      <Rect x={d.x + d.w - 20} y={d.y + 9} width={11} height={11} style="stroke" strokeWidth={1} color="#d7dae0" />
      <Rect x={d.x + d.w - 17} y={d.y + 12} width={5} height={5} style="stroke" strokeWidth={1} color="#d7dae0" />
    </Group>
  );
}

/** The load and its internal L / N runs (both constructions). */
function Inside() {
  return (
    <Group>
      <Wire pts={WIRES.L_IN} ink={WIRE_INK.L} width={2.2} />
      <Wire pts={WIRES.N_IN} ink={WIRE_INK.N} width={2.2} />
      <Shadow x={LOAD.x} y={LOAD.y} w={LOAD.w} h={LOAD.h} r={2} blur={1.8} dx={0.8} dy={1.4} />
      <RoundedRect x={LOAD.x} y={LOAD.y} width={LOAD.w} height={LOAD.h} r={2}>
        <LinearGradient start={vec(LOAD.x, LOAD.y)} end={vec(LOAD.x + 8, LOAD.y + LOAD.h)} colors={['#fbf8f1', '#cfc8ba', '#a9a294']} />
      </RoundedRect>
      <Line p1={vec(LOAD.x + 1.5, LOAD.y + 0.7)} p2={vec(LOAD.x + LOAD.w - 1.5, LOAD.y + 0.7)} color="rgba(255,255,255,0.9)" strokeWidth={0.5} />
      <Path path={mk(`M${LOAD.x + 4} ${LOAD.y + LOAD.h / 2} l3 -5 l4 10 l4 -10 l4 10 l3 -5`)} style="stroke" strokeWidth={1.1} color="#5a5248" />
      {/* cord entries (grommets) on the left wall */}
      {(['L', 'N'] as const).map((c) => (
        <Group key={c}>
          <Circle cx={DEV_TERM[c].x} cy={DEV_TERM[c].y} r={2.8}>
            <LinearGradient start={vec(DEV_TERM[c].x - 2.8, DEV_TERM[c].y - 2.8)} end={vec(DEV_TERM[c].x + 2.8, DEV_TERM[c].y + 2.8)} colors={['#4a4d55', '#1b1c20']} />
          </Circle>
          <Circle cx={DEV_TERM[c].x} cy={DEV_TERM[c].y} r={1.4} color="#08090b" />
        </Group>
      ))}
    </Group>
  );
}

function FaultMark() {
  const f = FAULT_AT;
  return (
    <Group>
      {/* the contact between L and the metal */}
      <Line p1={vec(f.x, DEVICE.y + 3)} p2={vec(f.x, f.y + 5)} color={INK.fault} strokeWidth={1.6} />
      <Path path={mk(`M${f.x - 4} ${f.y - 4} L${f.x + 4} ${f.y + 4} M${f.x + 4} ${f.y - 4} L${f.x - 4} ${f.y + 4}`)} style="stroke" strokeWidth={2.4} strokeCap="round" color="#0b0c0f" />
      <Path path={mk(`M${f.x - 4} ${f.y - 4} L${f.x + 4} ${f.y + 4} M${f.x + 4} ${f.y - 4} L${f.x - 4} ${f.y + 4}`)} style="stroke" strokeWidth={1.6} strokeCap="round" color={INK.fault} />
    </Group>
  );
}

function SignalPanel() {
  const p = PANEL;
  const dv = PANEL_DEVICE;
  const b = BRAID;
  // The circuit board's copper traces and two parts on it (a picture of
  // "the maker's circuit", nothing wired to anything outside it).
  const traces = useMemo(
    () => mk(`M${BOARD.x + 3} ${BOARD.y + 3} H${BOARD.x + 20} V${BOARD.y + 8} H${BOARD.x + 34} M${BOARD.x + 3} ${BOARD.y + 9} H${BOARD.x + 14} M${BOARD.x + 40} ${BOARD.y + 3} H${BOARD.x + 44}`),
    [],
  );
  return (
    <Group>
      <Shadow x={p.x} y={p.y} w={p.w} h={p.h} r={4} blur={3} dx={0.8} dy={1.6} opacity={0.5} />
      <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={4}>
        <LinearGradient start={vec(0, p.y)} end={vec(0, p.y + p.h)} colors={['#14171b', '#0e1013']} />
      </RoundedRect>
      <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={4} style="stroke" strokeWidth={0.8} color="#2c3038" />
      {/* the two signal wires, out of the braid at its left end */}
      {SIGNAL_WIRES.y.map((y, i) => (
        <Group key={y}>
          <Line p1={vec(SIGNAL_WIRES.x0, y)} p2={vec(b.x + 4, y)} color="#050506" strokeWidth={2.4} strokeCap="round" />
          <Line p1={vec(SIGNAL_WIRES.x0, y)} p2={vec(b.x + 4, y)} color={i === 0 ? '#e9eaee' : '#9aa0aa'} strokeWidth={1.6} strokeCap="round" />
          <Line p1={vec(SIGNAL_WIRES.x0, y - 0.4)} p2={vec(b.x + 4, y - 0.4)} color="rgba(255,255,255,0.6)" strokeWidth={0.4} />
          {/* the stripped, tinned ends */}
          <Line p1={vec(SIGNAL_WIRES.x0 - 3, y)} p2={vec(SIGNAL_WIRES.x0, y)} color="#c9ccd2" strokeWidth={0.9} />
        </Group>
      ))}
      {/* the outer jacket's cut end, then the braid shield over the pair */}
      <RoundedRect x={b.x - 1} y={b.y - 1} width={6} height={b.h + 2} r={2} color="#1c1d21" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={5} color="#3a3328" />
      <BraidTube x0={b.x + 2} x1={b.x + b.w - 2} y={b.y + b.h / 2} h={b.h - 2} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={5} style="stroke" strokeWidth={0.8} color="#8a7444" />
      {/* the device: metal chassis, its circuit board, the signal reference */}
      <Body x={dv.x} y={dv.y} w={dv.w} h={dv.h} r={3} ramp={['#6a707a', '#4a4f57', '#34383f', '#24272c']} />
      <RoundedRect x={dv.x + 3} y={dv.y + 12} width={dv.w - 6} height={dv.h - 15} r={2}>
        <LinearGradient start={vec(0, dv.y + 12)} end={vec(0, dv.y + dv.h - 3)} colors={['#0f1114', '#181a1e']} />
      </RoundedRect>
      <Screw x={dv.x + dv.w - 4} y={dv.y + 4} r={1.3} />
      <Screw x={dv.x + 4} y={dv.y + 4} r={1.3} />
      <RoundedRect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} r={1.5}>
        <LinearGradient start={vec(0, BOARD.y)} end={vec(0, BOARD.y + BOARD.h)} colors={['#2a6a40', '#1d4a2e', '#143823']} />
      </RoundedRect>
      <Path path={traces} style="stroke" strokeWidth={0.6} color="#c9a052" opacity={0.8} />
      <RoundedRect x={BOARD.x + 22} y={BOARD.y + 1.6} width={10} height={5} r={0.6} color="#141519" />
      <Line p1={vec(BOARD.x + 23, BOARD.y + 2.2)} p2={vec(BOARD.x + 31, BOARD.y + 2.2)} color="rgba(255,255,255,0.2)" strokeWidth={0.4} />
      <RoundedRect x={BOARD.x + 36} y={BOARD.y + 6.4} width={6} height={3} r={0.6} color="#c9b48a" />
      <RoundedRect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} r={1.5} style="stroke" strokeWidth={0.5} color="#0a2414" />
      {/* signal reference mark: a downward triangle */}
      <Path path={mk(`M${SIGNAL_REF.x - 4} ${SIGNAL_REF.y - 3} L${SIGNAL_REF.x + 4} ${SIGNAL_REF.y - 3} L${SIGNAL_REF.x} ${SIGNAL_REF.y + 3} Z`)} style="stroke" strokeWidth={1.1} color="#9fd0ff" />
      {/* the connector in the chassis wall: a metal shell with its flange */}
      <Rect x={dv.x - 2} y={b.y - 3} width={6} height={b.h + 6}>
        <LinearGradient start={vec(dv.x - 2, 0)} end={vec(dv.x + 4, 0)} colors={['#eef0f3', '#a9adb5', '#6b6f77']} />
      </Rect>
      <Rect x={dv.x - 2} y={b.y - 3} width={6} height={b.h + 6} style="stroke" strokeWidth={0.4} color="#2a2c31" />
    </Group>
  );
}

/* ── the current arrows ──────────────────────────────────────────────────── */

const ARROW_GAP = 20;
const ARROW_D = 'M-3.8 -3.8 L3.2 0 L-3.8 3.8 L-1.8 0 Z';

function FlowArrows({ path, run, color, phase0 }: { path: 'normal' | 'fault'; run: boolean; color: string; phase0: number }) {
  const fp = useMemo<FlowPath>(() => (path === 'fault' ? faultPath() : normalPath()), [path]);
  const n = arrowCount(fp.length, ARROW_GAP);
  const phase = useSharedValue(phase0);
  useEffect(() => {
    cancelAnimation(phase);
    if (!run) {
      phase.value = phase0; // still arrows, in the same places
      return undefined;
    }
    phase.value = phase0;
    phase.value = withRepeat(withTiming(phase0 + 1, { duration: 1400, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const chevron = useMemo(() => mk(ARROW_D), []);
  return (
    <Group>
      {Array.from({ length: n }, (_, i) => (
        <FlowArrow key={`${path}${i}`} i={i} n={n} path={fp} phase={phase} chevron={chevron} color={color} />
      ))}
    </Group>
  );
}

function FlowArrow({ i, n, path, phase, chevron, color }: { i: number; n: number; path: FlowPath; phase: SharedValue<number>; chevron: ReturnType<typeof mk>; color: string }) {
  const pts = path.pts;
  const cum = path.cum;
  const len = path.length;
  const hide = path.hide;
  const gap = len / n;
  const transform = useDerivedValue(() => {
    const d = ((((phase.value + i) * gap) % len) + len) % len;
    const q = pointAlong(pts, cum, d);
    return [{ translateX: q.x }, { translateY: q.y }, { rotate: q.a }];
  });
  const opacity = useDerivedValue(() => {
    const d = ((((phase.value + i) * gap) % len) + len) % len;
    return hiddenAt(hide, d) ? 0 : 1;
  });
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={chevron} color={color} />
      <Path path={chevron} style="stroke" strokeWidth={0.6} color="#0a1426" />
    </Group>
  );
}

/* ── the KEY's symbols (design 24 × 12) ──────────────────────────────────── */

function Swatch({ i, r }: { i: number; r: KR }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  const sym = KEY_SYMBOLS[i];
  const line = (ink: string) => (
    <Group transform={t}>
      <Line p1={vec(1, 6)} p2={vec(23, 6)} color="#050506" strokeWidth={3.8} />
      <Line p1={vec(1, 6)} p2={vec(23, 6)} color={ink} strokeWidth={2.6} />
    </Group>
  );
  const arrow = (ink: string) => (
    <Group transform={t}>
      <Line p1={vec(0, 6)} p2={vec(24, 6)} color="#3a3c42" strokeWidth={2.4} />
      <Group transform={[{ translateX: 12 }, { translateY: 6 }, { scale: 1.2 }]}>
        <Path path={mk(ARROW_D)} color={ink} />
      </Group>
    </Group>
  );
  switch (sym) {
    case 'L':
      return line(WIRE_INK.L);
    case 'N':
      return line(WIRE_INK.N);
    case 'PE':
      return line(WIRE_INK.PE);
    case 'source':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={0.5} width={22} height={11} r={1.5} color="#1a1d22" />
          <Circle cx={7} cy={6} r={3.6} style="stroke" strokeWidth={0.9} color="#d7dae0" />
          <Rect x={13} y={3.5} width={8.5} height={5} style="stroke" strokeWidth={0.8} color="rgba(255,198,77,0.9)" />
        </Group>
      );
    case 'breaker':
      return (
        <Group transform={t}>
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color={WIRE_INK.L} strokeWidth={1.6} />
          <RoundedRect x={6} y={2} width={12} height={8} r={1.2} color="#2a2d33" />
          <RoundedRect x={10} y={3.6} width={4} height={4.8} r={0.8} color="#d7dae0" />
        </Group>
      );
    case 'load':
      return (
        <Group transform={t}>
          <Line p1={vec(0, 6)} p2={vec(24, 6)} color="#c9ccd2" strokeWidth={0.9} />
          <RoundedRect x={6} y={2.5} width={12} height={7} r={1} color="#e7e1d4" />
          <Path path={mk('M7.5 6 l1.5 -2.5 l2 5 l2 -5 l2 5 l1.5 -2.5')} style="stroke" strokeWidth={0.7} color="#5a5248" />
        </Group>
      );
    case 'chassis':
      return (
        <Group transform={t}>
          <RoundedRect x={3} y={0.5} width={18} height={11} r={1.5} color="#4a4e56" />
          <RoundedRect x={5} y={2.5} width={14} height={7} r={1} color="#16181c" />
        </Group>
      );
    case 'fault':
      return (
        <Group transform={t}>
          <Path path={mk('M8 2 L16 10 M16 2 L8 10')} style="stroke" strokeWidth={1.8} strokeCap="round" color={INK.fault} />
        </Group>
      );
    case 'normalPath':
      return arrow(INK.blue);
    case 'faultPath':
      return arrow(INK.fault);
    case 'shield':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={3} width={22} height={6} r={3} color="#3a3328" />
          <Path path={mk('M3 3.5 L6 8.5 M6 3.5 L3 8.5 M8 3.5 L11 8.5 M11 3.5 L8 8.5 M13 3.5 L16 8.5 M16 3.5 L13 8.5 M18 3.5 L21 8.5 M21 3.5 L18 8.5')} style="stroke" strokeWidth={0.6} color="#d9b36a" />
        </Group>
      );
    case 'signalRef':
      return (
        <Group transform={t}>
          <Line p1={vec(12, 0.5)} p2={vec(12, 4)} color="#9fd0ff" strokeWidth={1} />
          <Path path={mk('M7 4 L17 4 L12 10 Z')} style="stroke" strokeWidth={1.1} color="#9fd0ff" />
        </Group>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  plate: { position: 'absolute', borderWidth: 1.5, borderColor: '#ff6b5e', backgroundColor: 'rgba(40,10,8,0.95)', gap: 1 },
  plateHead: { color: '#ff6b5e', fontFamily: fonts.oswaldSemiBold, letterSpacing: 0.6 },
  // No letter spacing: the longest chassis line (CHASSIS · MAY STAY LIVE) then fits the plate on one line at 360 pt wide and up.
  plateChassis: { fontFamily: fonts.oswaldMedium },
  plateText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold },
});

