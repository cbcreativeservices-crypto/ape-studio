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
 *
 * Owner answers 2026-12-15: where the speaker has the older input (C5) pins
 * 2, 3 and 1 run into an AUDIO CIRCUIT box inside it and the loop follows pin
 * 1 through that box; the USB loop runs under the mixer in its own lane, not
 * across its panel (A9); the meter is read aloud as “3 bars lit” (A7).
 */
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useDecorativeMotion } from '../../../../../features/settings/decorativeMotion';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { arrowCount, hiddenAt, pointAlong } from '../circuit/geometry';
import { fitBox, measurePath, polylineD, splitStageFont, toScreen, type Pt } from '../sharedB/fit';
import { oswaldWidth } from '../sharedB/textWidth';
import { Braid, CHEVRON_PATH, ChassisMark, INK, KeyStrip, Lbl, PeMark, SwArrows, SwPair, SwPe, SwShield, mk, type KeyCellSpec } from '../sharedB/parts';
import { CopperCoil, CoreBar, Jacket, JACKET, Knob, Led, Recess, RoundRecess, Shadow } from '../sharedB/finish';
import { coilD } from '../shields/geometry';
import { KEY_SYMBOLS, barsLit, groundLoopModel, keyHere, partsShown, pin1ViaAudio, type KeySymbol, type L08ScenarioId, type LoopId } from './model';
import { NOISE_BARS } from '../../engine/hum';
import {
  AUDIO,
  minSceneH,
  AUDIO_LANE,
  BOND1,
  BOND1_AUDIO,
  BOX,
  BROKEN_LOOP,
  BROKEN_LOOP_AUDIO,
  CHARGER,
  CORD_X,
  EARTH_Y,
  HORN,
  ISO,
  ISO_COIL,
  ISO_CORE,
  LABEL_AT,
  LAPTOP,
  METER,
  MIXER,
  OUTLET,
  OUTLET_Y,
  PAIR_AUDIO,
  PE_BOND,
  RADIO,
  ROW,
  SPEAKER,
  USB_PORT,
  USB_Y,
  WALL,
  WOOFER,
  loopHide,
  loopPoints,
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
  const loops = m.loops.length === 0 ? 'No loop path is complete.' : m.loops.map((l) => (l === 'usb' ? 'A loop runs through the laptop’s USB link and its charger.' : 'A loop runs through both PE connections, the building’s protective earth and the cable shield.')).join(' ');
  return [
    st.caption,
    'The mixer and the powered speaker each keep protective earth on their own power cords.',
    loops,
    m.brokenAt ? 'The isolator breaks the shield path in the cable.' : '',
    pin1ViaAudio(st.scenario) && !st.caption.includes('AUDIO CIRCUIT') ? 'Inside the powered speaker, pin 1 runs into the audio circuit, not straight to the chassis.' : '',
    `Modeled noise, for illustration only: ${m.word.toLowerCase()}, ${barsLit(m.bars)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/* ── the stage ───────────────────────────────────────────────────────────── */

export function GroundLoopStage({ w, h, st }: { w: number; h: number; st: LoopStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => splitStageFont(w, h, ts, KEY_SYMBOLS.length, st.keyItems, minSceneH(h)), [w, h, ts, st.keyItems]);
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

/** The building's protective earth. Where the whole line does not fit (a short phone) it is BUILDING PE, never a cut line. */
const EARTH_WORDS = 'BUILDING PE · ONE CONCEPTUAL PATH';

function LoopScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: LoopStageState }) {
  const fit = useMemo(() => fitBox(BOX, { x: 0, y: 0, w, h }, 6 * ts), [w, h, ts]);
  const P = (p: Pt) => toScreen(fit, p);
  const W = (du: number) => du * fit.s;
  const fs = 9.5 * ts;
  const m = groundLoopModel(st.scenario);
  const parts = partsShown(st.scenario);
  const has = (p: string) => parts.includes(p as never);
  const brokenLoop = m.brokenAt ? 'pe_shield' : null;
  // The older input (owner answer C5): pin 1 into the speaker's audio circuit.
  const viaAudio = pin1ViaAudio(st.scenario);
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
          <Speaker viaAudio={viaAudio} />
          <Cable isolator={has('isolator')} />
          {has('isolator') ? <Isolator /> : null}
          {has('laptop') ? <Laptop /> : null}
          {has('radio') ? <Radio /> : null}
          <Group>
            <Bond1 pts={BOND1.mixer} />
            {viaAudio ? <AudioLeads /> : <Bond1 pts={BOND1.speaker} />}
            <PeCord x={CORD_X.mixer} bondY={PE_BOND.mixer.y} />
            <PeCord x={CORD_X.speaker} bondY={PE_BOND.speaker.y} />
          </Group>
          {st.paths && brokenLoop ? <BrokenLoop viaAudio={viaAudio} /> : null}
          {st.paths ? m.loops.map((l) => <LoopArrows key={`${l}${viaAudio ? 'a' : ''}`} id={l} viaAudio={viaAudio} run={decorative && focused} />) : null}
          {/* over the loop path, so the path goes in one side of the box and comes out the other */}
          {viaAudio ? <AudioCircuit /> : null}
        </Group>
      </Canvas>

      {/* the modeled noise meter (words + bars, an illustrative model) */}
      <WalkAnchor id="ge.08.meter" style={{ position: 'absolute', left: meterAt.x, top: meterAt.y, width: W(METER.w), height: W(METER.h) }}>
        <View style={[styles.meter, { borderRadius: 6 * ts, paddingHorizontal: 5 * ts, paddingVertical: 2 * ts }]} accessibilityLiveRegion="polite">
          {/* tight line heights: head, bars and word fit the meter without touching */}
          <Text allowFontScaling={false} {...fitValue(9.5 * ts)} style={[styles.meterHead, { fontSize: 9.5 * ts, lineHeight: 11 * ts }]}>
            MODELED NOISE
          </Text>
          <View style={[styles.barsRow, { gap: 2 * ts, height: 8 * ts }]}>
            {Array.from({ length: NOISE_BARS }, (_, i) => (
              <View key={i} style={[styles.bar, { borderRadius: 1.5 * ts, backgroundColor: i < m.bars ? BAR_INK[i] : '#24262c' }]} />
            ))}
          </View>
          <Text allowFontScaling={false} {...fitValue(9.5 * ts)} style={[styles.meterWord, { fontSize: 9.5 * ts, lineHeight: 11 * ts, color: m.kind === 'none' ? INK.green : m.kind === 'radio' ? INK.orange : INK.amber }]}>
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
      <Lbl x={P(LABEL_AT.pair).x} y={P(LABEL_AT.pair).y} fs={fs} color={PAIR.p2} align="left" width={W(70)} tight>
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
        {oswaldWidth(EARTH_WORDS, fs, 0.5) <= W(190) ? EARTH_WORDS : 'BUILDING PE'}
      </Lbl>
      {viaAudio ? (
        // 9 pt, no letter spacing: 53.2 pt of words in a box 66 DU wide: one line on a 360 pt wide tall phone and up.
        // A 375 x 667 phone shows it whole too (owner answer R15, 2026-12-20); a 320 x 568 phone still cuts it.
        <Lbl x={P(LABEL_AT.audio).x} y={P(LABEL_AT.audio).y} fs={9 * ts} color={INK.print} width={W(AUDIO.w)} tight>
          AUDIO CIRCUIT
        </Lbl>
      ) : null}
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
      <Shadow x={r.x} y={r.y} w={r.w} h={r.h} r={3} blur={4} dx={1.6} dy={2.8} opacity={0.6} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.4, r.y + r.h)} colors={['#444a53', '#2a2e35', '#1d2025', '#14161a']} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3} style="stroke" strokeWidth={1.6} color={INK.steel} />
      <Line p1={vec(r.x + 3, r.y + 0.9)} p2={vec(r.x + r.w - 3, r.y + 0.9)} color="rgba(255,255,255,0.3)" strokeWidth={0.8} />
      {/* six channel strips: three knobs and a fader in its slot each */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = r.x + 9 + i * 13;
        return (
          <Group key={i}>
            {i > 0 ? <Line p1={vec(x - 6.5, r.y + 4)} p2={vec(x - 6.5, r.y + r.h - 4)} color="rgba(0,0,0,0.35)" strokeWidth={0.5} /> : null}
            {[60, 67, 74].map((y, j) => (
              <Knob key={y} x={x} y={y} r={2.3} angle={-0.9 + ((i + j) % 4) * 0.6} cap={j === 0 ? '#3a3d44' : '#2b2d33'} />
            ))}
            <Recess x={x - 0.8} y={80} w={1.6} h={13} r={0.6} />
            <RoundedRect x={x - 2.6} y={84 + (i % 3) * 2} width={5.2} height={2.8} r={0.6}>
              <LinearGradient start={vec(0, 84 + (i % 3) * 2)} end={vec(0, 86.8 + (i % 3) * 2)} colors={['#f4f5f7', '#b9bdc5', '#7d8189']} />
            </RoundedRect>
            <Line p1={vec(x - 2.2, 85.4 + (i % 3) * 2)} p2={vec(x + 2.2, 85.4 + (i % 3) * 2)} color="#2a2c31" strokeWidth={0.35} />
          </Group>
        );
      })}
      {/* the output connector's two pair leads */}
      <Line p1={vec(r.x + r.w - 10, ROW.p2)} p2={vec(WALL.mixer, ROW.p2)} color={PAIR.p2} strokeWidth={1.2} />
      <Line p1={vec(r.x + r.w - 10, ROW.p3)} p2={vec(WALL.mixer, ROW.p3)} color={PAIR.p3} strokeWidth={1.2} />
    </Group>
  );
}

function Speaker({ viaAudio }: { viaAudio: boolean }) {
  const r = SPEAKER;
  // The grille's perforations over the cabinet face (a fine dot grid).
  const dots = useMemo(() => {
    let d = '';
    for (let y = r.y + 6; y < r.y + r.h - 4; y += 3.2) {
      for (let x = r.x + 5; x < r.x + r.w - 4; x += 3.2) d += `M${x.toFixed(1)} ${y.toFixed(1)} h0.01 `;
    }
    return mk(d);
  }, [r.x, r.y, r.w, r.h]);
  return (
    <Group>
      <Shadow x={r.x} y={r.y} w={r.w} h={r.h} r={4} blur={4} dx={1.6} dy={2.8} opacity={0.6} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={4}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.5, r.y + r.h)} colors={['#3a3e45', '#22252a', '#17191d', '#101114']} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={4} style="stroke" strokeWidth={1.6} color={INK.steel} />
      <Line p1={vec(r.x + 4, r.y + 0.9)} p2={vec(r.x + r.w - 4, r.y + 0.9)} color="rgba(255,255,255,0.28)" strokeWidth={0.8} />
      {/* the horn: its mouth, the flare walls narrowing to the throat */}
      <RoundedRect x={HORN.x} y={HORN.y} width={HORN.w} height={HORN.h} r={2}>
        <LinearGradient start={vec(0, HORN.y)} end={vec(0, HORN.y + HORN.h)} colors={['#202227', '#0c0d10', '#16171b']} />
      </RoundedRect>
      <Path path={mk(`M${HORN.x + 3} ${HORN.y + 3} L${HORN.x + HORN.w / 2 - 2} ${HORN.y + HORN.h / 2} L${HORN.x + 3} ${HORN.y + HORN.h - 3} M${HORN.x + HORN.w - 3} ${HORN.y + 3} L${HORN.x + HORN.w / 2 + 2} ${HORN.y + HORN.h / 2} L${HORN.x + HORN.w - 3} ${HORN.y + HORN.h - 3}`)} style="stroke" strokeWidth={0.8} color="#4a4d55" />
      <RoundedRect x={HORN.x + HORN.w / 2 - 2} y={HORN.y + HORN.h / 2 - 2} width={4} height={4} r={1} color="#050506" />
      <RoundedRect x={HORN.x} y={HORN.y} width={HORN.w} height={HORN.h} r={2} style="stroke" strokeWidth={0.6} color="#5a5e68" />
      {/* the woofer: basket rim, rubber surround, cone, dust cap */}
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r} color="#0b0c0e" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r} style="stroke" strokeWidth={1.4} color="#4a4d55" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r * 0.86} style="stroke" strokeWidth={WOOFER.r * 0.14} color="#1d1f24" />
      <Path path={mk(`M${WOOFER.x - WOOFER.r * 0.8} ${WOOFER.y - WOOFER.r * 0.3} A${WOOFER.r * 0.86} ${WOOFER.r * 0.86} 0 0 1 ${WOOFER.x + WOOFER.r * 0.3} ${WOOFER.y - WOOFER.r * 0.8}`)} style="stroke" strokeWidth={0.8} color="rgba(255,255,255,0.18)" />
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r * 0.74}>
        <RadialGradient c={vec(WOOFER.x - 5, WOOFER.y - 6)} r={WOOFER.r} colors={['#4a4d55', '#24262b', '#121316']} />
      </Circle>
      <Circle cx={WOOFER.x} cy={WOOFER.y} r={WOOFER.r * 0.24}>
        <RadialGradient c={vec(WOOFER.x - 2, WOOFER.y - 2)} r={WOOFER.r * 0.3} colors={['#5a5e68', '#2a2c31']} />
      </Circle>
      {/* the perforated grille over the whole face, drawn faint so the drivers read through it */}
      <Path path={dots} style="stroke" strokeWidth={0.9} strokeCap="round" color="rgba(0,0,0,0.45)" />
      {viaAudio ? (
        // the older input: the pair is drawn all the way into the audio circuit
        <Group>
          <Path path={mk(polylineD(PAIR_AUDIO.p2))} style="stroke" strokeWidth={1.2} strokeJoin="round" color={PAIR.p2} />
          <Path path={mk(polylineD(PAIR_AUDIO.p3))} style="stroke" strokeWidth={1.2} strokeJoin="round" color={PAIR.p3} />
        </Group>
      ) : (
        <Group>
          <Line p1={vec(WALL.speaker, ROW.p2)} p2={vec(WALL.speaker + 8, ROW.p2)} color={PAIR.p2} strokeWidth={1.2} />
          <Line p1={vec(WALL.speaker, ROW.p3)} p2={vec(WALL.speaker + 8, ROW.p3)} color={PAIR.p3} strokeWidth={1.2} />
        </Group>
      )}
    </Group>
  );
}

/** The older input (owner answer C5): pin 1's lead INTO the audio circuit,
 *  and the circuit's own lead on to the chassis. */
function AudioLeads() {
  const end = BOND1_AUDIO.out[BOND1_AUDIO.out.length - 1];
  return (
    <Group>
      <Path path={mk(polylineD(BOND1_AUDIO.in))} style="stroke" strokeWidth={1.3} strokeJoin="round" color={INK.steel} />
      <Path path={mk(polylineD(BOND1_AUDIO.out))} style="stroke" strokeWidth={1.3} color={INK.steel} />
      <ChassisMark x={end.x} y={end.y} />
    </Group>
  );
}

/** The speaker's AUDIO CIRCUIT, cut away: a dark board with a fine edge (the
 *  isolator's look), a pad on its lower edge where each lead lands. */
function AudioCircuit() {
  const r = AUDIO;
  const floor = r.y + r.h;
  const pads: [number, string][] = [
    [AUDIO_LANE.p2, PAIR.p2],
    [AUDIO_LANE.p3, PAIR.p3],
    [AUDIO_LANE.pin1, INK.steel],
    [AUDIO_LANE.chassis, INK.steel],
  ];
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={1.5}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.4, r.y + r.h)} colors={['#23262c', '#16181c', '#0f1013']} />
      </RoundedRect>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={1.5} style="stroke" strokeWidth={0.9} color="#8a8e98" />
      <Line p1={vec(r.x + 2, r.y + 0.7)} p2={vec(r.x + r.w - 2, r.y + 0.7)} color="rgba(255,255,255,0.2)" strokeWidth={0.5} />
      {pads.map(([x, ink]) => (
        <Group key={x}>
          <Circle cx={x} cy={floor} r={1.1} color={ink} />
          <Circle cx={x} cy={floor} r={1.1} style="stroke" strokeWidth={0.3} color="#1a1b1e" />
        </Group>
      ))}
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
            <Group key={y}>
              <Circle cx={x} cy={y} r={1.9}>
                <LinearGradient start={vec(x - 1.8, y - 1.8)} end={vec(x + 1.8, y + 1.8)} colors={['#fff6d8', '#d9b45a', '#8f6a24']} />
              </Circle>
              <Circle cx={x} cy={y} r={1.9} style="stroke" strokeWidth={0.35} color="#1a1b1e" />
            </Group>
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
      {/* an inline isolation transformer: a small steel box, drawn cut away */}
      <Shadow x={ISO.x} y={ISO.y} w={ISO.w} h={ISO.h} r={3} blur={3} dx={1.2} dy={2} />
      <RoundedRect x={ISO.x} y={ISO.y} width={ISO.w} height={ISO.h} r={3}>
        <LinearGradient start={vec(ISO.x, ISO.y)} end={vec(ISO.x + ISO.w * 0.4, ISO.y + ISO.h)} colors={['#23262c', '#16181c', '#0f1013']} />
      </RoundedRect>
      <RoundedRect x={ISO.x} y={ISO.y} width={ISO.w} height={ISO.h} r={3} style="stroke" strokeWidth={1} color="#8a8e98" />
      <Line p1={vec(ISO.x + 3, ISO.y + 0.8)} p2={vec(ISO.x + ISO.w - 3, ISO.y + 0.8)} color="rgba(255,255,255,0.2)" strokeWidth={0.6} />
      <Line p1={vec(ISO.x, ROW.p2)} p2={vec(ISO_COIL.pri, ROW.p2)} color={PAIR.p2} strokeWidth={1.3} />
      <Line p1={vec(ISO.x, ROW.p3)} p2={vec(ISO_COIL.pri, ROW.p3)} color={PAIR.p3} strokeWidth={1.3} />
      <Line p1={vec(ISO_COIL.sec, ROW.p2)} p2={vec(ISO.x + ISO.w, ROW.p2)} color={PAIR.p2} strokeWidth={1.3} />
      <Line p1={vec(ISO_COIL.sec, ROW.p3)} p2={vec(ISO.x + ISO.w, ROW.p3)} color={PAIR.p3} strokeWidth={1.3} />
      {/* the laminated core between the windings, joined to neither */}
      {ISO_CORE.map((x) => (
        <CoreBar key={x} x={x} y0={ISO.y + 5} y1={ISO.y + ISO.h - 5} w={2.2} />
      ))}
      <CopperCoil path={pri} w={1.4} />
      <CopperCoil path={sec} w={1.4} />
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
      <Jacket d={usb} w={2.2} ink={JACKET.gray} />
      {/* the lid: a thin bezel round the glass, a reflection across it */}
      <Shadow x={s.x} y={s.y} w={s.w} h={s.h + b.h} r={2} blur={2.4} dx={1} dy={1.8} />
      <RoundedRect x={s.x} y={s.y} width={s.w} height={s.h} r={2}>
        <LinearGradient start={vec(s.x, s.y)} end={vec(s.x, s.y + s.h)} colors={['#2a2d33', '#1a1c21']} />
      </RoundedRect>
      <RoundedRect x={s.x + 2} y={s.y + 2} width={s.w - 4} height={s.h - 4} r={1}>
        <LinearGradient start={vec(s.x, s.y)} end={vec(s.x + s.w, s.y + s.h)} colors={['#173252', '#0d1726', '#0a1220']} />
      </RoundedRect>
      <Path path={mk(`M${s.x + 2} ${s.y + 2} L${s.x + s.w * 0.45} ${s.y + 2} L${s.x + s.w * 0.25} ${s.y + s.h - 2} L${s.x + 2} ${s.y + s.h - 2} Z`)} color="rgba(255,255,255,0.06)" />
      <Circle cx={s.x + s.w / 2} cy={s.y + 1} r={0.45} color="#050506" />
      {/* the base: an aluminum deck, its front lip lit */}
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#d9dce1', '#a9adb5', '#5d616a']} />
      </RoundedRect>
      <RoundedRect x={b.x + b.w / 2 - 6} y={b.y + b.h - 1.4} width={12} height={1} r={0.5} color="#7d8189" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5} style="stroke" strokeWidth={0.4} color="#2a2c31" />
      {/* the charger: a brick on a cord whose PE runs to its own outlet */}
      <Jacket d={chargerCord} w={1.8} ink={JACKET.black} />
      <Shadow x={CHARGER.x} y={CHARGER.y} w={CHARGER.w} h={CHARGER.h} r={1.5} blur={1.4} dx={0.6} dy={1} />
      <RoundedRect x={CHARGER.x} y={CHARGER.y} width={CHARGER.w} height={CHARGER.h} r={1.5}>
        <LinearGradient start={vec(CHARGER.x, CHARGER.y)} end={vec(CHARGER.x, CHARGER.y + CHARGER.h)} colors={['#3a3d44', '#1d1f24']} />
      </RoundedRect>
      <Led x={CHARGER.x + CHARGER.w - 2.4} y={CHARGER.y + 2.4} r={0.7} color="#5bff85" />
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
      {/* a handheld transmitter: rubber antenna, molded body, display, grille */}
      <Line p1={vec(antenna.x, body.y)} p2={vec(antenna.x, antenna.top)} color="#1c1d21" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(antenna.x - 0.4, body.y)} p2={vec(antenna.x - 0.4, antenna.top + 1)} color="rgba(255,255,255,0.25)" strokeWidth={0.5} strokeCap="round" />
      <Shadow x={body.x} y={body.y} w={body.w} h={body.h} r={2.4} blur={2} dx={0.8} dy={1.4} />
      <RoundedRect x={body.x} y={body.y} width={body.w} height={body.h} r={2.4}>
        <LinearGradient start={vec(body.x, body.y)} end={vec(body.x + body.w, body.y + body.h)} colors={['#44474f', '#2b2d33', '#17181c']} />
      </RoundedRect>
      <RoundedRect x={body.x + 2} y={body.y + 4} width={body.w - 4} height={7} r={1}>
        <LinearGradient start={vec(0, body.y + 4)} end={vec(0, body.y + 11)} colors={['#1d3a2a', '#14202a']} />
      </RoundedRect>
      {[0, 1, 2].map((i) => (
        <Line key={i} p1={vec(body.x + 3, body.y + 15 + i * 2.4)} p2={vec(body.x + body.w - 3, body.y + 15 + i * 2.4)} color="rgba(0,0,0,0.6)" strokeWidth={0.8} strokeCap="round" />
      ))}
      <RoundedRect x={body.x} y={body.y} width={body.w} height={body.h} r={2.4} style="stroke" strokeWidth={0.5} color="#08090b" />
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
      <Line p1={vec(x + 0.8, bondY + 7)} p2={vec(x + 0.8, OUTLET_Y + 1)} color="rgba(0,0,0,0.45)" strokeWidth={5} strokeCap="butt" />
      <Line p1={vec(x, bondY + 6)} p2={vec(x, OUTLET_Y)} color="#050506" strokeWidth={5.2} strokeCap="butt" />
      <Line p1={vec(x, bondY + 6)} p2={vec(x, OUTLET_Y)} color="#26282d" strokeWidth={4.4} strokeCap="butt" />
      <Line p1={vec(x - 1.3, bondY + 6)} p2={vec(x - 1.3, OUTLET_Y)} color="rgba(170,176,188,0.45)" strokeWidth={0.7} strokeCap="butt" />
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
      {/* an ivory receptacle: the two slots (the wider on the left) and the ground hole below */}
      <Shadow x={l} y={OUTLET_Y} w={OUTLET.w} h={OUTLET.h} r={2} blur={1.6} dx={0.6} dy={1.2} />
      <RoundedRect x={l} y={OUTLET_Y} width={OUTLET.w} height={OUTLET.h} r={2}>
        <LinearGradient start={vec(l, OUTLET_Y)} end={vec(l + OUTLET.w * 0.4, OUTLET_Y + OUTLET.h)} colors={['#fbf9f4', '#e3dfd6', '#c4beb1']} />
      </RoundedRect>
      <RoundedRect x={l} y={OUTLET_Y} width={OUTLET.w} height={OUTLET.h} r={2} style="stroke" strokeWidth={0.5} color="#7d776a" />
      <Recess x={l + 3.4} y={OUTLET_Y + 2.6} w={1.6} h={5} r={0.3} />
      <Recess x={l + OUTLET.w - 5} y={OUTLET_Y + 3} w={1.4} h={4.4} r={0.3} />
      <RoundRecess cx={x} cy={OUTLET_Y + 10.2} r={1.7} />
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
function BrokenLoop({ viaAudio }: { viaAudio: boolean }) {
  const dash = useMemo(() => [2.5, 3], []);
  const d = useMemo(() => polylineD(viaAudio ? BROKEN_LOOP_AUDIO : BROKEN_LOOP), [viaAudio]);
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
function LoopArrows({ id, viaAudio, run }: { id: LoopId; viaAudio: boolean; run: boolean }) {
  const path = useMemo(() => {
    const pts = loopPoints(id, viaAudio).map((p) => ({ x: p.x, y: p.y }));
    const { cum, length } = measurePath(pts);
    return { pts, cum, length, hide: loopHide(id, cum, viaAudio) };
  }, [id, viaAudio]);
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
    case 'audio':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={5} y={0.5} width={14} height={7} r={1.2} color="#16181c" />
            <RoundedRect x={5} y={0.5} width={14} height={7} r={1.2} style="stroke" strokeWidth={0.9} color="#8a8e98" />
            <Path path={mk('M2 11.4 L10 11.4 L10 7.5')} style="stroke" strokeWidth={1.2} strokeJoin="round" color={INK.steel} />
            <Circle cx={10} cy={7.5} r={1.1} color={INK.steel} />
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

