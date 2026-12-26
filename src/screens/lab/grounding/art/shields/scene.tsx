/**
 * Lesson 7 shields and phantom power — HOW IT LOOKS (charter §2 layer 3). The
 * Rack Unit's stage for Lesson 7: the drawing over its KEY, inline and in
 * FULL SCREEN (owner rule 2026-11-12: a drawing always carries its key).
 *
 * One conceptual picture, six views (model.ts): a sending device on the left
 * and a receiving one on the right, each a metal case (its chassis) with its
 * XLR on the inner wall and its power cord with PE below; between them the
 * signal pair on pins 2 and 3 and the shield on pin 1, each its own line.
 *   A — the shield on pin 1 at both ends, pin 1 to each chassis at the
 *       connector.
 *   B — the shield connected at the output end only, its open end drawn and
 *       labeled as an exception.
 *   C — an isolation transformer in the line: primary and secondary windings
 *       on either side of the core, no conductor joining the two sides, each
 *       side its own shield; PE on both cords.
 *   Phantom — the mixer's +48 V feed through two matched resistors to pins 2
 *       and 3, its 0 V to pin 1. Mic powered: DC arrows out on 2 and 3, back
 *       on 1. Pin 1 open: the break drawn, no arrows, NO POWER. Through a
 *       transformer: +48 V on the mixer side only, NO POWER at the mic.
 * The XLR mating-face views at the top show where each pin really sits. No
 * view ever shows protective earth lifted. A static drawing: nothing moves.
 *
 * Skia draws the parts; the words are React Native Text laid over the canvas
 * at fixed point sizes (≥ 9 pt, × the full-screen text scale), positioned
 * from the same geometry anchors.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { fitBox, polylineD, splitStageFont, toScreen, type Fit, type Pt } from '../sharedB/fit';
import { Braid, ChassisMark, Chevron, INK, KeyStrip, Lbl, PeMark, SwChassis, SwPair, SwPe, SwShield, mk, type KeyCellSpec } from '../sharedB/parts';
import { CopperCoil, CoreBar, RoundRecess, Screw, Shadow } from '../sharedB/finish';
import { FEMALE_FACE, KEY_SYMBOLS, MALE_FACE, devices, hasTransformer, isPhantom, keyHere, phantomOnPair, phantomPowered, type KeySymbol, type PinNo, type Side, type ViewId } from './model';
import { BLOCK, BOND1, BOX, BREAK, CHASSIS_MARK, CORD, DC_ARROWS, DEV, FACE, FACE_LABEL_R, FACE_R, FEED, LABEL_AT, OPEN_END, PE_MARK, PLUG, ROW, SHELL, WALL, XF, XF_COIL, XF_CORE, coilD } from './geometry';

export type ShieldsStageState = {
  view: ViewId;
  /** The lesson's caption for this view (what the screen reader hears). */
  caption: string;
  /** The lesson's figure.key, in order. */
  keyItems: readonly string[];
};

const PAIR = { p2: INK.amber, p3: '#d9a43a' } as const;

/** The words a screen reader hears for the picture on the glass. */
export function shieldsSummary(st: ShieldsStageState): string {
  const d = devices(st.view);
  const parts = [`${TAGS[st.view][0]}.`, st.caption];
  parts.push(`Both XLR connectors are shown from the mating face: pin 1 shield, pin 2 positive, pin 3 negative; the shell is a separate part.`);
  if (isPhantom(st.view)) parts.push(phantomPowered(st.view) ? 'The mic is powered.' : 'The mic gets no power.');
  parts.push(d.L.pe && d.R.pe ? 'Both devices keep protective earth on their power cords.' : 'The mixer keeps protective earth on its power cord; the mic has no power cord.');
  return parts.join(' ');
}

/** The two lines at the top of the drawing for each view. */
export const TAGS: Readonly<Record<ViewId, [string, string]>> = {
  a_standard: ['A · STANDARD', 'PIN 1 SHIELD AT BOTH ENDS'],
  b_one_end: ['B · EXCEPTION', 'SHIELD AT ONE END ONLY'],
  c_transformer: ['C · TRANSFORMER', 'NO WIRE JOINS THE SIDES'],
  p_normal: ['PHANTOM · MIC POWERED', '+48 V ON PINS 2 AND 3'],
  p_open_pin1: ['PHANTOM · PIN 1 OPEN', 'NO DC RETURN: NO POWER'],
  p_transformer: ['PHANTOM · TRANSFORMER', 'DC DOES NOT CROSS IT'],
};

/** The words under the cable for each view: [line, color]. */
const BELOW: Readonly<Record<ViewId, [string, string][]>> = {
  a_standard: [['PIN 1 TO CHASSIS AT EACH END', INK.dim]],
  b_one_end: [['OPEN END · EXCEPTION', INK.orange], ['NOT THE DEFAULT', INK.orange]],
  c_transformer: [['EACH SIDE HAS ITS OWN SHIELD', INK.dim], ['PE STAYS ON EACH DEVICE', INK.pe]],
  p_normal: [['DC RETURN ON PIN 1', INK.blue]],
  p_open_pin1: [['BREAK IN PIN 1', INK.red], ['THE MIC GETS NO POWER', INK.red]],
  p_transformer: [['DC STOPS AT THE TRANSFORMER', INK.blue], ['NO PHANTOM ON THE MIC SIDE', INK.orange]],
};

/* ── the stage ───────────────────────────────────────────────────────────── */

export function ShieldsStage({ w, h, st }: { w: number; h: number; st: ShieldsStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => splitStageFont(w, h, ts, KEY_SYMBOLS.length, st.keyItems, Math.round(BOX.h * 0.75)), [w, h, ts, st.keyItems]);
  const cells = useMemo<KeyCellSpec[]>(() => KEY_SYMBOLS.map((sym) => keyCell(sym, st.view)), [st.view]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id="ge.07.drawing" style={{ width: w, height: S.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={shieldsSummary(st)} style={{ width: w, height: S.scene.h }}>
          <ShieldsScene w={w} h={S.scene.h} ts={ts} view={st.view} />
        </View>
      </WalkAnchor>
      <WalkAnchor id="ge.07.key" style={{ width: w, height: S.key.shown }}>
        <KeyStrip w={w} layout={S.layout} shown={S.key.shown} ts={ts} items={st.keyItems} cells={cells} note="DIM LINES: OTHER VIEWS" />
      </WalkAnchor>
    </View>
  );
}

function ShieldsScene({ w, h, ts, view }: { w: number; h: number; ts: number; view: ViewId }) {
  const fit = useMemo(() => fitBox(BOX, { x: 0, y: 0, w, h }, 6 * ts), [w, h, ts]);
  const P = (p: Pt) => toScreen(fit, p);
  const W = (du: number) => du * fit.s;
  // A label's room never goes under its words: on a short glass the drawing shrinks and the words do not.
  const Wt = (du: number) => du * Math.max(fit.s, ts);
  const fs = 9.5 * ts;
  const d = devices(view);
  const phantom = isPhantom(view);
  const xf = hasTransformer(view);
  const powered = phantomPowered(view);
  const onPair = phantomOnPair(view);
  const [tag, tag2] = TAGS[view];
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Group transform={[{ translateX: fit.ox }, { translateY: fit.oy }, { scale: fit.s }]}>
          <Case side="L" rounded={phantom} />
          <Case side="R" rounded={false} />
          <CircuitBlock side="L" />
          {phantom ? <PhantomFeed /> : <CircuitBlock side="R" />}
          <Cable view={view} />
          {xf ? <Transformer /> : null}
          {(['L', 'R'] as Side[]).map((s) => (
            <Group key={s}>
              <Bond1 side={s} />
              <ConnectorBody side={s} />
              <XlrFace side={s} female={d[s].face === 'female'} />
              {d[s].pe ? <Cord side={s} /> : null}
            </Group>
          ))}
          {view === 'p_normal' ? DC_ARROWS.map((a, i) => <Chevron key={i} x={a.x} y={a.y} a={a.a} color={INK.blue} k={1.1} />) : null}
        </Group>
      </Canvas>

      {/* the view's own two lines */}
      <Lbl x={P(LABEL_AT.tag).x} y={P(LABEL_AT.tag).y} fs={10 * ts} color={INK.amber} value width={W(146)}>
        {tag}
      </Lbl>
      <Lbl x={P(LABEL_AT.tag2).x} y={Math.max(P(LABEL_AT.tag2).y, P(LABEL_AT.faceText.L).y + 22 * ts)} fs={fs} color={INK.print} value width={W(150)}>
        {tag2}
      </Lbl>

      {/* the mating-face views: pin numbers outside the shell, and what they are */}
      {(['L', 'R'] as Side[]).map((s) => {
        const face = d[s].face === 'female' ? FEMALE_FACE : MALE_FACE;
        return ([1, 2, 3] as PinNo[]).map((n) => {
          const p = face[n];
          const len = Math.hypot(p.x, p.y) || 1;
          const at = P({ x: FACE[s].x + (p.x / len) * FACE_LABEL_R, y: FACE[s].y + (p.y / len) * FACE_LABEL_R });
          return (
            <Lbl key={`${s}${n}`} x={at.x} y={at.y} fs={9.5 * ts} color={n === 1 ? INK.print : n === 3 ? PAIR.p3 : PAIR.p2} face="mono" width={14 * ts}>
              {String(n)}
            </Lbl>
          );
        });
      })}
      <Lbl x={P(LABEL_AT.faceText.L).x} y={P(LABEL_AT.faceText.L).y} fs={fs} color={INK.dim} align="left" width={W(56)}>
        MALE
      </Lbl>
      <Lbl x={P(LABEL_AT.faceText.L).x} y={P(LABEL_AT.faceText.L).y + 11 * ts} fs={9 * ts} color={INK.dim} align="left" width={Wt(60)}>
        MATING FACE
      </Lbl>
      <Lbl x={P(LABEL_AT.faceText.R).x} y={P(LABEL_AT.faceText.R).y} fs={fs} color={INK.dim} align="right" width={W(56)}>
        FEMALE
      </Lbl>
      <Lbl x={P(LABEL_AT.faceText.R).x} y={P(LABEL_AT.faceText.R).y + 11 * ts} fs={9 * ts} color={INK.dim} align="right" width={Wt(60)}>
        MATING FACE
      </Lbl>

      {/* device names */}
      {(['L', 'R'] as Side[]).map((s) => (
        <Lbl key={s} x={P(LABEL_AT.name[s]).x} y={P(LABEL_AT.name[s]).y} fs={fs} color={INK.print} value width={W(DEV[s].w - 6)}>
          {d[s].name}
        </Lbl>
      ))}
      <Lbl x={P({ x: BLOCK.L.x + BLOCK.L.w / 2, y: BLOCK.L.y + BLOCK.L.h / 2 }).x} y={P({ x: 0, y: BLOCK.L.y + BLOCK.L.h / 2 }).y} fs={9 * ts} color={INK.dim} value wrap width={W(BLOCK.L.w - 4)}>
        {phantom ? 'MIC CIRCUIT' : 'OUT STAGE'}
      </Lbl>
      {!phantom ? (
        <Lbl x={P({ x: BLOCK.R.x + BLOCK.R.w / 2, y: 0 }).x} y={P({ x: 0, y: BLOCK.R.y + BLOCK.R.h / 2 }).y} fs={9 * ts} color={INK.dim} value wrap width={W(BLOCK.R.w - 4)}>
          IN STAGE
        </Lbl>
      ) : null}

      {/* the pins on the cable */}
      <Lbl x={P({ x: LABEL_AT.pinsL.x, y: 0 }).x} y={P({ x: 0, y: ROW[2] - 7 }).y} fs={fs} color={PAIR.p2} align="left" width={W(44)}>
        2 (+)
      </Lbl>
      <Lbl x={P({ x: LABEL_AT.pinsL.x, y: 0 }).x} y={P({ x: 0, y: ROW[3] - 7 }).y} fs={fs} color={PAIR.p3} align="left" width={W(44)}>
        3 (−)
      </Lbl>
      <Lbl x={P({ x: LABEL_AT.pinsL.x, y: 0 }).x} y={P({ x: 0, y: ROW[1] - 7 }).y} fs={fs} color={INK.shield} align="left" width={Wt(46)}>
        1 · SHIELD
      </Lbl>
      {([2, 3, 1] as PinNo[]).map((n) => (
        <Lbl key={n} x={P({ x: LABEL_AT.pinsR.x, y: 0 }).x} y={P({ x: 0, y: ROW[n] - 7 }).y} fs={fs} color={n === 1 ? INK.shield : n === 3 ? PAIR.p3 : PAIR.p2} face="mono" align="right" width={W(14)}>
          {String(n)}
        </Lbl>
      ))}

      {/* transformer windings */}
      {xf ? (
        <>
          <Lbl x={P(LABEL_AT.primary).x} y={P(LABEL_AT.primary).y} fs={fs} color={INK.print} align="right" width={W(66)} value>
            PRIMARY
          </Lbl>
          <Lbl x={P(LABEL_AT.secondary).x} y={P(LABEL_AT.secondary).y} fs={fs} color={INK.print} align="left" width={W(70)} value>
            SECONDARY
          </Lbl>
        </>
      ) : null}

      {/* phantom words */}
      {phantom ? (
        <>
          {onPair !== 'none'
            ? ([2, 3] as PinNo[]).map((n) => (
                <Lbl key={n} x={P({ x: LABEL_AT.onPair[onPair], y: 0 }).x} y={P({ x: 0, y: ROW[n] - 7 }).y} fs={fs} color={INK.blue} face="mono" width={W(36)}>
                  +48 V
                </Lbl>
              ))
            : null}
          <Lbl x={P(LABEL_AT.plus48).x} y={P(LABEL_AT.plus48).y} fs={fs} color={INK.blue} face="mono" align="right" width={W(28)} value>
            +48 V
          </Lbl>
          <Lbl x={P(LABEL_AT.matched).x} y={P(LABEL_AT.matched).y} fs={9 * ts} color={INK.dim} width={W(40)} value tight>
            MATCHED
          </Lbl>
          <Lbl x={P(LABEL_AT.status).x} y={P(LABEL_AT.status).y} fs={fs} color={powered ? INK.green : INK.red} width={W(48)} value>
            {powered ? 'POWERED' : 'NO POWER'}
          </Lbl>
          <Lbl x={P(LABEL_AT.noCord).x} y={P(LABEL_AT.noCord).y} fs={fs} color={INK.dim} align="left" width={Wt(94)}>
            NO POWER CORD
          </Lbl>
          <Lbl x={P(LABEL_AT.noCord).x} y={P(LABEL_AT.noCord).y + 12 * ts} fs={fs} color={INK.dim} align="left" width={Wt(94)}>
            RUNS ON PHANTOM
          </Lbl>
        </>
      ) : null}

      {/* under the cable */}
      {BELOW[view].map(([text, color], i) => (
        <Lbl key={i} x={P(i ? LABEL_AT.below2 : LABEL_AT.below1).x} y={P(i ? LABEL_AT.below2 : LABEL_AT.below1).y} fs={9 * ts} color={color} value tight width={W(150)}>
          {text}
        </Lbl>
      ))}

      {/* power cords: PE, in words */}
      {(['L', 'R'] as Side[]).map((s) =>
        d[s].pe ? (
          <View key={s} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
            <Lbl x={P(LABEL_AT.pe[s]).x} y={P(LABEL_AT.pe[s]).y} fs={fs} color={INK.pe} align={s === 'L' ? 'left' : 'right'} width={W(60)}>
              PE
            </Lbl>
            <Lbl x={P(LABEL_AT.cord[s]).x} y={P(LABEL_AT.cord[s]).y} fs={fs} color={INK.dim} align={s === 'L' ? 'left' : 'right'} width={W(70)}>
              POWER CORD
            </Lbl>
          </View>
        ) : null,
      )}
    </View>
  );
}

/* ── parts ───────────────────────────────────────────────────────────────── */

function Case({ side, rounded }: { side: Side; rounded: boolean }) {
  const r = DEV[side];
  const rr = rounded ? 12 : 3;
  // A mic body (rounded) has no case screws; an equipment case has four.
  const screws = rounded
    ? []
    : [
        [r.x + 4, r.y + 4],
        [r.x + r.w - 4, r.y + 4],
        [r.x + 4, r.y + r.h - 4],
        [r.x + r.w - 4, r.y + r.h - 4],
      ];
  return (
    <Group>
      <Shadow x={r.x} y={r.y} w={r.w} h={r.h} r={rr} blur={4} dx={1.6} dy={2.8} opacity={0.6} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={rr}>
        <LinearGradient start={vec(r.x, r.y)} end={vec(r.x + r.w * 0.4, r.y + r.h)} colors={['#444a53', '#2a2e35', '#1d2025', '#14161a']} />
      </RoundedRect>
      {/* the metal case IS the chassis: a steel rim, lit along the top */}
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={rr} style="stroke" strokeWidth={1.6} color={INK.steel} />
      <RoundedRect x={r.x + 2.2} y={r.y + 2.2} width={r.w - 4.4} height={r.h - 4.4} r={Math.max(1, rr - 2)} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.55)" />
      <Line p1={vec(r.x + 3, r.y + 0.9)} p2={vec(r.x + r.w - 3, r.y + 0.9)} color="rgba(255,255,255,0.3)" strokeWidth={0.8} />
      {screws.map(([x, y]) => (
        <Screw key={`${x}-${y}`} x={x} y={y} r={1.5} />
      ))}
    </Group>
  );
}

function CircuitBlock({ side }: { side: Side }) {
  const b = BLOCK[side];
  const inner = side === 'L' ? b.x + b.w : b.x;
  const wall = WALL[side];
  return (
    <Group>
      {/* the stage's circuit board: solder mask, a chip, its copper pads */}
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={2} blur={1.6} dx={0.6} dy={1.2} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={2}>
        <LinearGradient start={vec(0, b.y)} end={vec(0, b.y + b.h)} colors={['#1f4a30', '#163a25', '#0f2a1a']} />
      </RoundedRect>
      <RoundedRect x={b.x + b.w * 0.25} y={b.y + 3} width={b.w * 0.5} height={5} r={0.6} color="#121317" />
      <Line p1={vec(b.x + b.w * 0.25 + 1, b.y + 3.6)} p2={vec(b.x + b.w * 0.75 - 1, b.y + 3.6)} color="rgba(255,255,255,0.18)" strokeWidth={0.4} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={2} style="stroke" strokeWidth={0.8} color="#3a5a44" />
      <Line p1={vec(inner, ROW[2])} p2={vec(wall, ROW[2])} color={PAIR.p2} strokeWidth={1.2} />
      <Line p1={vec(inner, ROW[3])} p2={vec(wall, ROW[3])} color={PAIR.p3} strokeWidth={1.2} />
      {[ROW[2], ROW[3]].map((y) => (
        <Circle key={y} cx={inner} cy={y} r={1.3} color="#d9b45a" />
      ))}
    </Group>
  );
}

/** The cable: the signal pair on rows 2 and 3, the shield on row 1 — each its
 *  own line — joined per the model (A, B, C, phantom). */
function Cable({ view }: { view: ViewId }) {
  const xf = hasTransformer(view);
  const L = WALL.L;
  const R = WALL.R;
  const pairSpans: [number, number][] = xf ? [[L, XF.x], [XF.x + XF.w, R]] : [[L, R]];
  return (
    <Group>
      {pairSpans.map(([a, b]) => (
        <Group key={a}>
          <Line p1={vec(a, ROW[2])} p2={vec(b, ROW[2])} color={PAIR.p2} strokeWidth={2} />
          <Line p1={vec(a, ROW[3])} p2={vec(b, ROW[3])} color={PAIR.p3} strokeWidth={2} />
        </Group>
      ))}
      {/* the shield (pin 1) */}
      {view === 'b_one_end' ? (
        <Group>
          <Braid x0={L} x1={OPEN_END.x - OPEN_END.r} y={ROW[1]} />
          <Circle cx={OPEN_END.x} cy={ROW[1]} r={OPEN_END.r} style="stroke" strokeWidth={1.2} color={INK.orange} />
        </Group>
      ) : view === 'p_open_pin1' ? (
        <Group>
          <Braid x0={L} x1={BREAK.x0} y={ROW[1]} />
          <Braid x0={BREAK.x1} x1={R} y={ROW[1]} />
          {/* torn ends */}
          <Path path={mk(`M${BREAK.x0} ${ROW[1] - 3} L${BREAK.x0 + 2} ${ROW[1] - 1} L${BREAK.x0} ${ROW[1] + 1} L${BREAK.x0 + 2} ${ROW[1] + 3}`)} style="stroke" strokeWidth={1} color={INK.red} />
          <Path path={mk(`M${BREAK.x1} ${ROW[1] - 3} L${BREAK.x1 - 2} ${ROW[1] - 1} L${BREAK.x1} ${ROW[1] + 1} L${BREAK.x1 - 2} ${ROW[1] + 3}`)} style="stroke" strokeWidth={1} color={INK.red} />
        </Group>
      ) : xf ? (
        <Group>
          <Braid x0={L} x1={XF.x} y={ROW[1]} />
          <Braid x0={XF.x + XF.w} x1={R} y={ROW[1]} />
        </Group>
      ) : (
        <Braid x0={L} x1={R} y={ROW[1]} />
      )}
    </Group>
  );
}

function Transformer() {
  const pri = useMemo(() => mk(coilD(XF_COIL.pri, 1, XF_COIL.top, XF_COIL.bottom, XF_COIL.turns, XF_COIL.bulge)), []);
  const sec = useMemo(() => mk(coilD(XF_COIL.sec, -1, XF_COIL.top, XF_COIL.bottom, XF_COIL.turns, XF_COIL.bulge)), []);
  return (
    <Group>
      {/* the transformer's can: a steel housing, drawn cut away */}
      <Shadow x={XF.x} y={XF.y} w={XF.w} h={XF.h} r={3} blur={3} dx={1.2} dy={2} />
      <RoundedRect x={XF.x} y={XF.y} width={XF.w} height={XF.h} r={3}>
        <LinearGradient start={vec(XF.x, XF.y)} end={vec(XF.x + XF.w * 0.4, XF.y + XF.h)} colors={['#23262c', '#16181c', '#0f1013']} />
      </RoundedRect>
      <RoundedRect x={XF.x} y={XF.y} width={XF.w} height={XF.h} r={3} style="stroke" strokeWidth={1} color="#5a5e68" />
      <Line p1={vec(XF.x + 3, XF.y + 0.8)} p2={vec(XF.x + XF.w - 3, XF.y + 0.8)} color="rgba(255,255,255,0.2)" strokeWidth={0.6} />
      {/* leads from the case edge to each winding's two ends */}
      <Line p1={vec(XF.x, ROW[2])} p2={vec(XF_COIL.pri, ROW[2])} color={PAIR.p2} strokeWidth={1.4} />
      <Line p1={vec(XF.x, ROW[3])} p2={vec(XF_COIL.pri, ROW[3])} color={PAIR.p3} strokeWidth={1.4} />
      <Line p1={vec(XF_COIL.sec, ROW[2])} p2={vec(XF.x + XF.w, ROW[2])} color={PAIR.p2} strokeWidth={1.4} />
      <Line p1={vec(XF_COIL.sec, ROW[3])} p2={vec(XF.x + XF.w, ROW[3])} color={PAIR.p3} strokeWidth={1.4} />
      {/* the core: two stacks of laminations between the windings, joined to neither */}
      {XF_CORE.map((x) => (
        <CoreBar key={x} x={x} y0={XF.y + 6} y1={XF.y + XF.h - 6} w={2.6} />
      ))}
      <CopperCoil path={pri} w={1.6} />
      <CopperCoil path={sec} w={1.6} />
      {/* each side's shield terminal */}
      {[XF.x, XF.x + XF.w].map((x) => (
        <Group key={x}>
          <Circle cx={x} cy={ROW[1]} r={2.2}>
            <LinearGradient start={vec(x - 2, ROW[1] - 2)} end={vec(x + 2, ROW[1] + 2)} colors={['#f4f5f7', '#9aa0aa']} />
          </Circle>
          <Circle cx={x} cy={ROW[1]} r={2.2} style="stroke" strokeWidth={0.35} color="#2a2c31" />
        </Group>
      ))}
    </Group>
  );
}

/** Inside the mixer: +48 V through two matched resistors to pins 2 and 3;
 *  the supply's 0 V back to pin 1 at the chassis. */
function PhantomFeed() {
  const { res, busX, busTop, supply } = FEED;
  const sTop = supply.y - supply.r;
  const sBot = supply.y + supply.r;
  return (
    <Group>
      {([2, 3] as PinNo[]).map((n) => (
        <Group key={n}>
          <Line p1={vec(WALL.R, ROW[n])} p2={vec(res.x, ROW[n])} color={n === 3 ? PAIR.p3 : PAIR.p2} strokeWidth={1.2} />
          <Shadow x={res.x} y={ROW[n] - res.h / 2} w={res.w} h={res.h} r={1} blur={1} dx={0.5} dy={0.9} />
          <RoundedRect x={res.x} y={ROW[n] - res.h / 2} width={res.w} height={res.h} r={1}>
            <LinearGradient start={vec(res.x, ROW[n] - 3)} end={vec(res.x + 3, ROW[n] + 3)} colors={['#f4efe4', '#bdb6a8']} />
          </RoundedRect>
          <Line p1={vec(res.x + res.w, ROW[n])} p2={vec(busX, ROW[n])} color={INK.blue} strokeWidth={1.2} />
        </Group>
      ))}
      <Path path={mk(polylineD([{ x: busX, y: ROW[3] }, { x: busX, y: busTop }, { x: supply.x, y: busTop }, { x: supply.x, y: sTop }]))} style="stroke" strokeWidth={1.2} color={INK.blue} />
      <Circle cx={busX} cy={ROW[2]} r={1.5} color={INK.blue} />
      <Circle cx={busX} cy={ROW[3]} r={1.5} color={INK.blue} />
      {/* the DC source symbol: a circle with + at the top and − below */}
      <Circle cx={supply.x} cy={supply.y} r={supply.r} color="#0f1420" />
      <Circle cx={supply.x} cy={supply.y} r={supply.r} style="stroke" strokeWidth={1.2} color={INK.blue} />
      <Path path={mk(`M${supply.x - 2} ${supply.y - 3} h4 M${supply.x} ${supply.y - 5} v4 M${supply.x - 2} ${supply.y + 3.2} h4`)} style="stroke" strokeWidth={0.9} color={INK.print} />
      {/* 0 V return to pin 1 (and the chassis bond) */}
      <Path path={mk(polylineD([{ x: supply.x, y: sBot }, { x: supply.x, y: ROW[1] }, { x: CHASSIS_MARK.R.x, y: ROW[1] }]))} style="stroke" strokeWidth={1.2} color={INK.steel} />
    </Group>
  );
}

function Bond1({ side }: { side: Side }) {
  const p = useMemo(() => mk(polylineD(BOND1[side])), [side]);
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={1.3} color={INK.steel} />
      <ChassisMark x={CHASSIS_MARK[side].x} y={CHASSIS_MARK[side].y} />
    </Group>
  );
}

/** The connector body on the wall (its shell, separate from pin 1) and the
 *  three terminals inside it. */
function ConnectorBody({ side }: { side: Side }) {
  const s = SHELL[side];
  const x = WALL[side];
  return (
    <Group>
      {/* the panel connector's metal body in the wall (its shell, separate
          from pin 1), and the three solder cups inside it */}
      <RoundedRect x={s.x} y={s.y} width={s.w} height={s.h} r={2}>
        <LinearGradient start={vec(s.x, s.y)} end={vec(s.x + s.w, s.y + s.h)} colors={['rgba(200,204,212,0.26)', 'rgba(141,146,156,0.14)', 'rgba(90,94,102,0.2)']} />
      </RoundedRect>
      <RoundedRect x={s.x} y={s.y} width={s.w} height={s.h} r={2} style="stroke" strokeWidth={1} color="#b5bac4" />
      <Line p1={vec(s.x + 1.2, s.y + 1)} p2={vec(s.x + 1.2, s.y + s.h - 1)} color="rgba(255,255,255,0.35)" strokeWidth={0.5} />
      {([1, 2, 3] as PinNo[]).map((n) => (
        <Group key={n}>
          <Circle cx={x} cy={ROW[n]} r={2.2}>
            <LinearGradient start={vec(x - 2, ROW[n] - 2)} end={vec(x + 2, ROW[n] + 2)} colors={['#fff6d8', '#d9b45a', '#8f6a24']} />
          </Circle>
          <Circle cx={x} cy={ROW[n]} r={2.2} style="stroke" strokeWidth={0.5} color="#1a1b1e" />
        </Group>
      ))}
    </Group>
  );
}

/** The XLR as seen from its mating face: shell ring, insert, latch / key at
 *  the top, pins (male) or sockets (female). */
function XlrFace({ side, female }: { side: Side; female: boolean }) {
  const c = FACE[side];
  const face = female ? FEMALE_FACE : MALE_FACE;
  return (
    <Group>
      <Circle cx={c.x + 1.2} cy={c.y + 2} r={FACE_R} color="rgba(0,0,0,0.6)">
        <BlurMask blur={2.4} style="normal" />
      </Circle>
      <Circle cx={c.x} cy={c.y} r={FACE_R}>
        <LinearGradient start={vec(c.x - FACE_R, c.y - FACE_R)} end={vec(c.x + FACE_R, c.y + FACE_R)} colors={['#f3f5f8', '#c4c8cf', '#9da2ab', '#61656d']} />
      </Circle>
      <Circle cx={c.x} cy={c.y} r={FACE_R - 0.6} style="stroke" strokeWidth={0.5} color="rgba(255,255,255,0.6)" />
      <Circle cx={c.x} cy={c.y} r={FACE_R} style="stroke" strokeWidth={0.5} color="#2a2c31" />
      <Circle cx={c.x} cy={c.y} r={FACE_R - 2.8}>
        <RadialGradient c={vec(c.x + 3, c.y + 4)} r={FACE_R} colors={['#24272c', '#17181c', '#0e0f12']} />
      </Circle>
      <Circle cx={c.x} cy={c.y} r={FACE_R - 2.8} style="stroke" strokeWidth={1} color="rgba(0,0,0,0.75)" />
      {female ? (
        // the latch tab at the top of the socket
        <Group>
          <Rect x={c.x - 3} y={c.y - FACE_R + 1.2} width={6} height={3}>
            <LinearGradient start={vec(0, c.y - FACE_R + 1.2)} end={vec(0, c.y - FACE_R + 4.2)} colors={['#eef0f3', '#9aa0aa']} />
          </Rect>
          <Rect x={c.x - 3} y={c.y - FACE_R + 1.2} width={6} height={3} style="stroke" strokeWidth={0.35} color="#2a2c31" />
        </Group>
      ) : (
        // the key slot in the plug's shell at the top
        <Rect x={c.x - 2.5} y={c.y - FACE_R - 0.4} width={5} height={3.6} color={INK.glass} />
      )}
      {([1, 2, 3] as PinNo[]).map((n) => {
        const p = { x: c.x + face[n].x * FACE_R, y: c.y + face[n].y * FACE_R };
        return female ? (
          <Group key={n}>
            {/* a socket: a chamfered hole into the insert, the contact deep inside */}
            <RoundRecess cx={p.x} cy={p.y} r={2.7} />
            <Circle cx={p.x + 0.3} cy={p.y + 0.4} r={1} color="rgba(217,180,90,0.45)" />
            <Circle cx={p.x} cy={p.y} r={2.7} style="stroke" strokeWidth={0.8} color="#80858f" />
          </Group>
        ) : (
          <Group key={n}>
            <Circle cx={p.x + 0.5} cy={p.y + 0.8} r={2.4} color="rgba(0,0,0,0.6)" />
            <Circle cx={p.x} cy={p.y} r={2.4}>
              <RadialGradient c={vec(p.x - 0.9, p.y - 1)} r={3.8} colors={['#fffaea', '#e9c46a', '#a8823f']} />
            </Circle>
            <Circle cx={p.x} cy={p.y} r={2.4} style="stroke" strokeWidth={0.4} color="#5a4010" />
          </Group>
        );
      })}
    </Group>
  );
}

/** A power cord with its PE conductor (drawn as the green core), bonded to
 *  the case at the PE mark; a three-prong plug at its end, the center (earth)
 *  prong longest. PE is connected in every view. */
function Cord({ side }: { side: Side }) {
  const c = CORD[side];
  const pe = PE_MARK[side];
  return (
    <Group>
      {/* the cord's jacket, its PE conductor shown as the green core */}
      <Line p1={vec(c.x + 0.8, c.top + 1)} p2={vec(c.x + 0.8, c.plugY + 1)} color="rgba(0,0,0,0.45)" strokeWidth={5} strokeCap="butt" />
      <Line p1={vec(c.x, c.top)} p2={vec(c.x, c.plugY)} color="#050506" strokeWidth={5.2} strokeCap="butt" />
      <Line p1={vec(c.x, c.top)} p2={vec(c.x, c.plugY)} color="#26282d" strokeWidth={4.4} strokeCap="butt" />
      <Line p1={vec(c.x - 1.3, c.top)} p2={vec(c.x - 1.3, c.plugY)} color="rgba(170,176,188,0.45)" strokeWidth={0.7} strokeCap="butt" />
      <Line p1={vec(c.x, pe.y + 6)} p2={vec(c.x, c.plugY)} color={INK.pe} strokeWidth={1.2} />
      <PeMark x={pe.x} y={pe.y} />
      {/* a three-prong plug: the molded body with grip ribs, the blades, the
          center (earth) prong longest */}
      <Shadow x={c.x - PLUG.w / 2} y={c.plugY} w={PLUG.w} h={PLUG.h} r={2} blur={1.6} dx={0.6} dy={1.2} />
      <RoundedRect x={c.x - PLUG.w / 2} y={c.plugY} width={PLUG.w} height={PLUG.h} r={2}>
        <LinearGradient start={vec(c.x - PLUG.w / 2, c.plugY)} end={vec(c.x + PLUG.w / 2, c.plugY + PLUG.h)} colors={['#4a4d55', '#2a2c31', '#141518']} />
      </RoundedRect>
      {[0.3, 0.5, 0.7].map((f) => (
        <Line key={f} p1={vec(c.x - PLUG.w / 2 + 2, c.plugY + PLUG.h * f)} p2={vec(c.x + PLUG.w / 2 - 2, c.plugY + PLUG.h * f)} color="rgba(0,0,0,0.5)" strokeWidth={0.5} />
      ))}
      <Line p1={vec(c.x - PLUG.w / 2 + 2, c.plugY + 0.7)} p2={vec(c.x + PLUG.w / 2 - 2, c.plugY + 0.7)} color="rgba(255,255,255,0.25)" strokeWidth={0.5} />
      {[c.x - 5, c.x + 3.4].map((x) => (
        <Rect key={x} x={x} y={c.plugY + PLUG.h} width={1.6} height={PLUG.prong}>
          <LinearGradient start={vec(x, 0)} end={vec(x + 1.6, 0)} colors={['#fff1c2', '#d9b45a', '#8f6a24']} />
        </Rect>
      ))}
      <Rect x={c.x - 0.9} y={c.plugY + PLUG.h} width={1.8} height={PLUG.prong + 2.5} color={INK.pe} />
    </Group>
  );
}

/* ── the KEY's swatches ──────────────────────────────────────────────────── */

function keyCell(sym: KeySymbol, view: ViewId): KeyCellSpec {
  const here = keyHere(sym, view);
  switch (sym) {
    case 'pin1':
      return { here, swatch: <Circle cx={4} cy={6} r={2.4} color="#f2f3f5" />, letter: '1', letterColor: INK.print };
    case 'pin2':
      return { here, swatch: <Circle cx={4} cy={6} r={2.4} color="#f2f3f5" />, letter: '2', letterColor: PAIR.p2 };
    case 'pin3':
      return { here, swatch: <Circle cx={4} cy={6} r={2.4} color="#f2f3f5" />, letter: '3', letterColor: PAIR.p3 };
    case 'pair':
      return { here, swatch: <SwPair /> };
    case 'shield':
      return { here, swatch: <SwShield /> };
    case 'shell':
      return {
        here,
        swatch: (
          <Group>
            <Circle cx={12} cy={6} r={5.6} style="stroke" strokeWidth={1.8} color="#b5bac4" />
            <Circle cx={12} cy={6} r={4.2} color="#17181c" />
          </Group>
        ),
      };
    case 'chassis':
      return { here, swatch: <SwChassis /> };
    case 'pe':
      return { here, swatch: <SwPe /> };
    case 'open':
      return {
        here,
        swatch: (
          <Group>
            <Line p1={vec(0, 6)} p2={vec(16, 6)} color="#4a4e57" strokeWidth={3} />
            <Circle cx={19} cy={6} r={2.4} style="stroke" strokeWidth={1.1} color={INK.orange} />
          </Group>
        ),
      };
    case 'primary':
      return { here, swatch: <Group><Path path={mk(coilD(8, 1, 1, 11, 3, 5))} style="stroke" strokeWidth={1.2} color="#e0a35a" /><Line p1={vec(17, 0.5)} p2={vec(17, 11.5)} color="#9a9ea8" strokeWidth={1} /></Group> };
    case 'secondary':
      return { here, swatch: <Group><Line p1={vec(7, 0.5)} p2={vec(7, 11.5)} color="#9a9ea8" strokeWidth={1} /><Path path={mk(coilD(16, -1, 1, 11, 3, 5))} style="stroke" strokeWidth={1.2} color="#e0a35a" /></Group> };
    case 'feed':
      return { here, swatch: <Group><Line p1={vec(0, 6)} p2={vec(24, 6)} color={PAIR.p2} strokeWidth={1.4} /><Chevron x={12} y={6} a={Math.PI} color={INK.blue} /></Group> };
    case 'resistors':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={3} y={1.5} width={14} height={3.6} r={0.8} color="#d8d2c4" />
            <RoundedRect x={3} y={7} width={14} height={3.6} r={0.8} color="#d8d2c4" />
            <Line p1={vec(17, 3.3)} p2={vec(21, 3.3)} color={INK.blue} strokeWidth={0.9} />
            <Line p1={vec(17, 8.8)} p2={vec(21, 8.8)} color={INK.blue} strokeWidth={0.9} />
            <Line p1={vec(21, 3.3)} p2={vec(21, 8.8)} color={INK.blue} strokeWidth={0.9} />
          </Group>
        ),
      };
    case 'return':
    default:
      return { here, swatch: <Group><Line p1={vec(0, 6)} p2={vec(24, 6)} color="#4a4e57" strokeWidth={3} /><Chevron x={12} y={6} a={0} color={INK.blue} /></Group> };
  }
}

export type { Fit };
