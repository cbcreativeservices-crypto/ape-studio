/**
 * Lesson 7 — the static stability drawing (the Rack Unit's stage), over its
 * KEY, inline and in FULL SCREEN (the Grounding lab's KeyStripA: the lesson's
 * figure.key, in order).
 *
 * THE MODEL: a true-shape side view on one scale. A base plate of half-width
 * b with its two edges marked, a post, an arm and a heavy load; the combined
 * center of mass (dot) and its vertical projection line down to the floor at
 * offset x; the b and x dimensions in meters under the floor; the axis. The
 * placement plate reads INSIDE / THRESHOLD / OUTSIDE — never "safe" — and
 * OUTSIDE adds a STILL dashed ghost leaning about the pivot edge: "would tip"
 * (no fall animation, nothing injured). A CONDITION hangs its tag on the load
 * and the HOLD plate overrides any ideal result.
 *
 * THE SCENES: five still side views (approved pairing, stacked on a case, a
 * blocked leg, an unbraked rack, the public beside a leaning speaker). No
 * person is drawn. RESTRICT draws the restricted area boundary and the plate
 * reads PENDING QUALIFIED CORRECTION. Static: nothing moves, no sound. Words
 * are React Native Text at ≥ 9 pt over a Skia canvas.
 */
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurMask, Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { keyTextW, stageSplit, type Rect as KR } from '../../../grounding/art/keyStripA/geometry';
import { KeyStripA } from '../../../grounding/art/keyStripA/scene';
import { CONDITION_LABEL, PLACEMENT_LABEL, SCENES, fmtM, type StabilityResult } from '../../engine/stability';
import { BODY, HAZARD_SCENES, KEY_SYMBOLS, TIP_DEG, bodyParts, keyHere, modelHoldWhy, responseOf, type MRect, type StabState } from './model';
import { AXIS_LABELS, AXIS_TICKS, MODEL_BANNER, NEED_H, PIVOT_TEXT, audienceStripH, pivotLabel, plateRects, pr, px, py, stabLayout, type Rect as R, type StabLayout } from './geometry';

/** The axis numbers that fit: every 0.4 m when there is room, else every
 *  0.8 m, else only "0 m" (a short glass ran "−0.8−0.40 m0.4" together). */
function axisLabelsFor(L: StabLayout): readonly number[] {
  const room = 28 * L.ts;
  if (0.4 * L.s >= room) return AXIS_LABELS;
  if (0.8 * L.s >= room) return AXIS_LABELS.filter((t) => Math.abs(Math.abs(t) - 0.4) > 1e-9);
  return [0];
}

const INK = {
  glass: '#0b0c0f',
  print: '#e9eaee',
  dim: '#a6a8b0',
  floor: '#8d9099',
  body: '#3b3f47',
  bodyEdge: '#6c717c',
  load: '#1d2026',
  edge: colors.amber,
  com: '#f4f5f7',
  proj: '#9fd0ff',
  inside: '#8fb8ff',
  threshold: colors.amber,
  outside: '#ff6b5e',
  hold: '#ff6b5e',
  restricted: colors.amber,
};

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

export type StabilityStageState = {
  s: StabState;
  result: StabilityResult;
  keyItems: readonly string[];
  summary: string;
};

export function StabilityStage({ w, h, st }: { w: number; h: number; st: StabilityStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => stageSplit(w, h, ts, st.keyItems.length, st.keyItems, NEED_H * ts, keyTextW, 3), [w, h, ts, st.keyItems]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id="sa.07.model" style={{ width: w, height: S.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={st.summary} style={{ width: w, height: S.scene.h, overflow: 'hidden' }}>
          <StabScene w={w} h={S.scene.h} ts={ts} st={st} />
        </View>
      </WalkAnchor>
      <WalkAnchor id="sa.07.key" style={{ width: w, height: S.key.shown }}>
        <KeyStripA
          w={w}
          layout={S.layout}
          shown={S.key.shown}
          ts={ts}
          items={st.keyItems}
          swatch={(i, r) => <Swatch i={i} r={r} />}
          here={(i) => keyHere(KEY_SYMBOLS[i], st.s)}
          letter={(i) => (KEY_SYMBOLS[i] === 'offset' ? { text: 'x', color: INK.proj } : null)}
          note="DIM LINES: NOT IN THE DRAWING NOW"
        />
      </WalkAnchor>
    </View>
  );
}

function StabScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: StabilityStageState }) {
  const L = useMemo(() => stabLayout(w, h, ts), [w, h, ts]);
  const words = plateWords(st);
  const hold = plateRects(L, words.left.text, words.right.text).plateR;
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <Plates L={L} st={st} />
        {st.s.scene ? <SceneArt L={L} st={st} /> : <ModelArt L={L} st={st} />}
      </Canvas>
      <Words L={L} st={st} w={w} />
      <WalkAnchor id="sa.07.banner" style={[styles.spot, { left: L.banner.x, top: L.banner.y, width: L.banner.w, height: L.banner.h }]}>
        <View />
      </WalkAnchor>
      <WalkAnchor id="sa.07.hold" style={[styles.spot, { left: hold.x, top: hold.y, width: hold.w, height: hold.h }]}>
        <View />
      </WalkAnchor>
    </View>
  );
}

/* ── plates (Skia) ───────────────────────────────────────────────────────── */

type PlateWords = { text: string; ink: string; strong: boolean };

/** The two plates' words. Left: the placement (or the scene's name). Right:
 *  the condition / HOLD (or the scene's status). Never a "safe" word. */
export function plateWords(st: StabilityStageState): { left: PlateWords; right: PlateWords } {
  const s = st.s;
  if (s.scene) {
    const sc = SCENES.find((q) => q.id === s.scene);
    const hazard = HAZARD_SCENES.includes(s.scene);
    const r = responseOf(s);
    const left = { text: `SCENE · ${sc?.label ?? ''}`, ink: INK.print, strong: false };
    if (!hazard) return { left, right: { text: 'NO HAZARD SHOWN', ink: INK.dim, strong: false } };
    if (r === 'restrict') return { left, right: { text: 'HOLD · PENDING QUALIFIED CORRECTION', ink: INK.hold, strong: true } };
    if (r) return { left, right: { text: 'STOP · NEVER APPROACH OR CATCH IT', ink: INK.hold, strong: true } };
    return { left, right: { text: 'HOLD · CHOOSE A RESPONSE', ink: INK.hold, strong: true } };
  }
  const res = st.result;
  const left = !res.ok
    ? { text: 'NO VALUE', ink: colors.orange, strong: false }
    : res.placement === 'inside'
      ? { text: `${PLACEMENT_LABEL.inside} · IN THIS MODEL ONLY`, ink: INK.inside, strong: false }
      : res.placement === 'threshold'
        ? { text: `${PLACEMENT_LABEL.threshold} · ON THE EDGE`, ink: INK.threshold, strong: true }
        : { text: `${PLACEMENT_LABEL.outside} · WOULD TIP`, ink: INK.outside, strong: true };
  // C2 (owner 2026-12-15): at THRESHOLD and at OUTSIDE the plate reads HOLD with CONDITION on NONE too,
  // as the STATUS readout and the red box do (model.modelHoldWhy).
  const why = res.ok ? modelHoldWhy(s) : s.condition !== 'none' ? 'condition' : null;
  const right =
    why === 'condition'
      ? { text: `HOLD · ${CONDITION_LABEL[s.condition]}`, ink: INK.hold, strong: true }
      : why
        ? { text: `HOLD · ${PLACEMENT_LABEL[why]}`, ink: INK.hold, strong: true }
        : { text: 'CONDITION: NONE', ink: INK.dim, strong: false };
  return { left, right };
}

function Plates({ L, st }: { L: StabLayout; st: StabilityStageState }) {
  const k = L.ts;
  const p = plateWords(st);
  const P = plateRects(L, p.left.text, p.right.text);
  const plate = (r: R, pw: PlateWords) => (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} color="#14161a" />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} style="stroke" strokeWidth={(pw.strong ? 1.6 : 0.8) * k} color={pw.strong ? pw.ink : '#3e434d'} />
    </Group>
  );
  return (
    <Group>
      <RoundedRect x={L.banner.x} y={L.banner.y} width={L.banner.w} height={L.banner.h} r={3 * k} color="#15171c" />
      <RoundedRect x={L.banner.x} y={L.banner.y} width={L.banner.w} height={L.banner.h} r={3 * k} style="stroke" strokeWidth={0.8 * k} color="#4a4f5a" />
      {plate(P.plateL, p.left)}
      {plate(P.plateR, p.right)}
    </Group>
  );
}

/* ── the model (Skia) ────────────────────────────────────────────────────── */

/** A loudspeaker cabinet seen front-on, filling the points rect `q`: a
 *  painted cabinet lit from the upper left, the perforated grille panel, the
 *  woofer and the horn seen through it, the top grip pocket and the four
 *  corner protectors. Drawn in the rect the engine gives it, never resized. */
function Cabinet({ q, k }: { q: R; k: number }) {
  const s = Math.min(q.w, q.h);
  const inset = Math.max(1.2 * k, s * 0.07);
  const g = { x: q.x + inset, y: q.y + inset * 1.6, w: q.w - 2 * inset, h: q.h - inset * 2.6 };
  const woofer = { cx: q.x + q.w / 2, cy: q.y + q.h * 0.62, r: s * 0.3 };
  const horn = { cx: q.x + q.w / 2, cy: q.y + q.h * 0.2, r: s * 0.12 };
  let perf = '';
  const step = Math.max(1.1 * k, s * 0.045);
  for (let y = g.y + step * 0.6; y < g.y + g.h - step * 0.3; y += step) perf += `M${g.x.toFixed(2)} ${y.toFixed(2)} L${(g.x + g.w).toFixed(2)} ${y.toFixed(2)} `;
  const cp = Math.max(1.4 * k, s * 0.1);
  return (
    <Group>
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={2 * k}>
        <LinearGradient start={vec(q.x, q.y)} end={vec(q.x + q.w * 0.5, q.y + q.h)} colors={['#3e4149', '#2a2c32', '#1b1c20', '#141518']} />
      </RoundedRect>
      <RoundedRect x={g.x} y={g.y} width={g.w} height={g.h} r={1.2 * k} color="#111215" />
      {/* the drivers, seen through the grille */}
      <Circle cx={woofer.cx} cy={woofer.cy} r={woofer.r}>
        <RadialGradient c={vec(woofer.cx - woofer.r * 0.3, woofer.cy - woofer.r * 0.35)} r={woofer.r * 1.3} colors={['#3a3d45', '#1b1c20', '#0b0c0f']} />
      </Circle>
      <Circle cx={woofer.cx} cy={woofer.cy} r={woofer.r} style="stroke" strokeWidth={1 * k} color="#5c616c" />
      <Circle cx={woofer.cx} cy={woofer.cy} r={woofer.r * 0.32} color="#26282e" />
      <RoundedRect x={horn.cx - horn.r * 2} y={horn.cy - horn.r} width={horn.r * 4} height={horn.r * 2} r={horn.r * 0.6} color="#0b0c0f" />
      <RoundedRect x={horn.cx - horn.r * 2} y={horn.cy - horn.r} width={horn.r * 4} height={horn.r * 2} r={horn.r * 0.6} style="stroke" strokeWidth={0.8 * k} color="#5c616c" />
      {/* the grille's perforation, over the drivers */}
      <Path path={perf} style="stroke" strokeWidth={0.55 * k} color="rgba(160,166,178,0.4)">
        <DashPathEffect intervals={[0.55 * k, step - 0.55 * k]} />
      </Path>
      <RoundedRect x={g.x} y={g.y} width={g.w} height={g.h} r={1.2 * k} style="stroke" strokeWidth={0.6 * k} color="#0b0c0f" />
      {/* the top grip pocket and the corner protectors */}
      <RoundedRect x={q.x + q.w * 0.3} y={q.y + inset * 0.3} width={q.w * 0.4} height={inset * 1.1} r={inset * 0.5} color="#0b0c0f" />
      {[
        [q.x, q.y],
        [q.x + q.w - cp, q.y],
        [q.x, q.y + q.h - cp],
        [q.x + q.w - cp, q.y + q.h - cp],
      ].map(([x, y]) => (
        <RoundedRect key={`${x}-${y}`} x={x} y={y} width={cp} height={cp} r={cp * 0.35} color="#0e0f12" />
      ))}
      <Line p1={vec(q.x + 2 * k, q.y + 0.6 * k)} p2={vec(q.x + q.w - 2 * k, q.y + 0.6 * k)} color="rgba(255,255,255,0.22)" strokeWidth={0.7 * k} />
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={2 * k} style="stroke" strokeWidth={0.9 * k} color="#6c717c" />
    </Group>
  );
}

/** A tube (a pole or a strut) from p0 to p1: dark rim, metal body, lit line. */
function Tube({ x0, y0, x1, y1, w, k, metal = '#8d929c' }: { x0: number; y0: number; x1: number; y1: number; w: number; k: number; metal?: string }) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  // the lit side faces the upper left: pick the normal that points up or left
  let lx = (-(y1 - y0) / len) * w * 0.22 * k;
  let ly = ((x1 - x0) / len) * w * 0.22 * k;
  if (lx + ly > 0) {
    lx = -lx;
    ly = -ly;
  }
  return (
    <Group>
      <Line p1={vec(x0, y0)} p2={vec(x1, y1)} color="#0b0c0f" strokeWidth={(w + 0.9) * k} strokeCap="round" />
      <Line p1={vec(x0, y0)} p2={vec(x1, y1)} color={metal} strokeWidth={w * k} strokeCap="round" />
      <Line p1={vec(x0 + lx, y0 + ly)} p2={vec(x1 + lx, y1 + ly)} color="rgba(255,255,255,0.55)" strokeWidth={Math.max(0.4, w * 0.25) * k} strokeCap="round" />
    </Group>
  );
}

function BodyShapes({ L, parts, ghost = false }: { L: StabLayout; parts: ReturnType<typeof bodyParts>; ghost?: boolean }) {
  const k = L.ts;
  const rects = [parts.base, parts.post, parts.arm, parts.load].map((m) => pr(L, m));
  if (ghost) {
    return (
      <Group>
        {rects.map((r, i) => (
          <Rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} style="stroke" strokeWidth={1 * k} color="rgba(255,107,94,0.75)">
            <DashPathEffect intervals={[3 * k, 2.5 * k]} />
          </Rect>
        ))}
      </Group>
    );
  }
  const [base, post, arm, load] = rects;
  return (
    <Group>
      {/* the soft contact shadow under the base plate */}
      <Oval x={base.x - 2 * k} y={base.y + base.h - 1.5 * k} width={base.w + 6 * k} height={4 * k} color="rgba(0,0,0,0.55)">
        <BlurMask blur={2 * k} style="normal" />
      </Oval>
      {/* the post: a chrome tube; the arm: a steel bar with its clamp at the post */}
      <Rect x={post.x} y={post.y} width={post.w} height={post.h}>
        <LinearGradient start={vec(post.x, 0)} end={vec(post.x + post.w, 0)} colors={['#5d626b', '#eef1f6', '#9aa0ab', '#3a3d45']} />
      </Rect>
      <Rect x={post.x} y={post.y} width={post.w} height={post.h} style="stroke" strokeWidth={0.5 * k} color="#15161a" />
      <Rect x={arm.x} y={arm.y} width={arm.w} height={arm.h}>
        <LinearGradient start={vec(0, arm.y)} end={vec(0, arm.y + arm.h)} colors={['#8d929c', '#5a5f69', '#3b3f47']} />
      </Rect>
      <Rect x={arm.x} y={arm.y} width={arm.w} height={arm.h} style="stroke" strokeWidth={0.5 * k} color="#15161a" />
      <RoundedRect x={post.x - 1.4 * k} y={arm.y + arm.h} width={post.w + 2.8 * k} height={Math.max(3 * k, arm.h * 1.4)} r={0.8 * k} color="#2c2f36" />
      {/* the base plate: a steel plate with its lit bevel and two rubber pads */}
      <Rect x={base.x} y={base.y} width={base.w} height={base.h}>
        <LinearGradient start={vec(0, base.y)} end={vec(0, base.y + base.h)} colors={['#7c818b', '#4b4f57', '#2c2f36']} />
      </Rect>
      <Line p1={vec(base.x, base.y + 0.5 * k)} p2={vec(base.x + base.w, base.y + 0.5 * k)} color="rgba(255,255,255,0.45)" strokeWidth={0.6 * k} />
      {[base.x + 1 * k, base.x + base.w - 1 * k - Math.min(6 * k, base.w * 0.12)].map((x) => (
        <Rect key={x} x={x} y={base.y + base.h - Math.min(1.6 * k, base.h * 0.4)} width={Math.min(6 * k, base.w * 0.12)} height={Math.min(1.6 * k, base.h * 0.4)} color="#0b0c0f" />
      ))}
      <Rect x={base.x} y={base.y} width={base.w} height={base.h} style="stroke" strokeWidth={0.8 * k} color={INK.bodyEdge} />
      {/* the heavy load: a loudspeaker cabinet */}
      <Cabinet q={load} k={k} />
    </Group>
  );
}

function Floor({ L, w }: { L: StabLayout; w: number }) {
  const k = L.ts;
  return (
    <Group>
      {/* the floor: a level stage deck in section, lit along its top edge */}
      <Rect x={0} y={L.floorY} width={w} height={2.4 * k}>
        <LinearGradient start={vec(0, L.floorY)} end={vec(0, L.floorY + 2.4 * k)} colors={['#3a3d45', '#16171b']} />
      </Rect>
      <Line p1={vec(0, L.floorY)} p2={vec(w, L.floorY)} color={INK.floor} strokeWidth={1.6 * k} />
      {AXIS_TICKS.map((t) => (
        <Line key={t} p1={vec(px(L, t), L.floorY)} p2={vec(px(L, t), L.floorY + (AXIS_LABELS.includes(t as never) ? 4 : 2.5) * k)} color={INK.floor} strokeWidth={0.8 * k} />
      ))}
    </Group>
  );
}

function ModelArt({ L, st }: { L: StabLayout; st: StabilityStageState }) {
  const k = L.ts;
  const res = st.result;
  const w = L.ox * 2;
  if (!res.ok) return <Floor L={L} w={w} />;
  const parts = bodyParts(res.b, res.x);
  const com = { x: px(L, parts.com.x), y: py(L, parts.com.y) };
  const edgeL = px(L, -res.b);
  const edgeR = px(L, res.b);
  const pivot = { x: res.x >= 0 ? edgeR : edgeL, y: L.floorY };
  const tip = res.x >= 0 ? TIP_DEG : -TIP_DEG;
  const arrowB = L.rows.dimB + L.rowH / 2;
  const arrowX = L.rows.dimX + L.rowH / 2;
  return (
    <Group>
      <Floor L={L} w={w} />
      {res.placement === 'outside' ? (
        <Group origin={vec(pivot.x, pivot.y)} transform={[{ rotate: (tip * Math.PI) / 180 }]}>
          <BodyShapes L={L} parts={parts} ghost />
        </Group>
      ) : null}
      <BodyShapes L={L} parts={parts} />
      {/* the base's edges, ± b */}
      {[edgeL, edgeR].map((x) => (
        <Line key={x} p1={vec(x, L.floorY - 9 * k)} p2={vec(x, L.floorY + 6 * k)} color={INK.edge} strokeWidth={1.6 * k} />
      ))}
      {/* the vertical projection line (gravity only) and the center of mass */}
      <Line p1={vec(com.x, com.y)} p2={vec(com.x, L.floorY)} color={INK.proj} strokeWidth={1.2 * k}>
        <DashPathEffect intervals={[4 * k, 3 * k]} />
      </Line>
      <Circle cx={com.x} cy={L.floorY} r={2.2 * k} color={INK.proj} />
      <Circle cx={com.x} cy={com.y} r={5 * k} color={INK.glass} />
      <Circle cx={com.x} cy={com.y} r={5 * k} style="stroke" strokeWidth={1.6 * k} color={INK.com} />
      <Circle cx={com.x} cy={com.y} r={2 * k} color={INK.com} />
      {res.placement === 'outside' ? <Circle cx={pivot.x} cy={pivot.y} r={4.5 * k} style="stroke" strokeWidth={1.4 * k} color={INK.outside} /> : null}
      {/* the dimensions: b and x from the base center */}
      <Dim x0={px(L, 0)} x1={edgeR} y={arrowB} k={k} color={INK.edge} />
      <Dim x0={px(L, 0)} x1={px(L, Math.abs(res.x))} y={arrowX} k={k} color={INK.proj} />
    </Group>
  );
}

/** A dimension line from x0 to x1 with end bars. */
function Dim({ x0, x1, y, k, color }: { x0: number; x1: number; y: number; k: number; color: string }) {
  return (
    <Group>
      <Line p1={vec(x0, y - 4 * k)} p2={vec(x0, y + 4 * k)} color={color} strokeWidth={1 * k} />
      {x1 - x0 > 0.5 ? <Line p1={vec(x0, y)} p2={vec(x1, y)} color={color} strokeWidth={1.2 * k} /> : null}
      <Line p1={vec(x1, y - 4 * k)} p2={vec(x1, y + 4 * k)} color={color} strokeWidth={1 * k} />
    </Group>
  );
}

/* ── the inspection scenes (Skia, meters) ────────────────────────────────── */

/** A road case seen from the side (meters): laminate body, aluminum edge
 *  extrusions, the lid seam with its two latches, chrome ball corners and a
 *  recessed spring grip in the middle of the side. */
function CaseSide({ L, m }: { L: StabLayout; m: MRect }) {
  const k = L.ts;
  const q = pr(L, m);
  const e = Math.max(1.4 * k, 0.03 * L.s);
  const lidY = q.y + q.h * 0.2;
  const cr = Math.max(2 * k, 0.04 * L.s);
  return (
    <Group>
      <Oval x={q.x - 2 * k} y={q.y + q.h - 1.5 * k} width={q.w + 6 * k} height={4 * k} color="rgba(0,0,0,0.55)">
        <BlurMask blur={2 * k} style="normal" />
      </Oval>
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={1.5 * k}>
        <LinearGradient start={vec(q.x, q.y)} end={vec(q.x + q.w * 0.5, q.y + q.h)} colors={['#4a4e57', '#33363d', '#23252b']} />
      </RoundedRect>
      <RoundedRect x={q.x + e / 2} y={q.y + e / 2} width={q.w - e} height={q.h - e} r={1.2 * k} style="stroke" strokeWidth={e}>
        <LinearGradient start={vec(q.x, q.y)} end={vec(q.x + q.w, q.y + q.h)} colors={['#e3e6ec', '#b6bbc4', '#7c818b']} />
      </RoundedRect>
      <Rect x={q.x} y={lidY - e / 2} width={q.w} height={e} color="#a9aeb7" />
      <Line p1={vec(q.x, lidY)} p2={vec(q.x + q.w, lidY)} color="#15161a" strokeWidth={0.5 * k} />
      {[0.25, 0.75].map((t) => (
        <RoundedRect key={t} x={q.x + q.w * t - 2.4 * k} y={lidY - 2.6 * k} width={4.8 * k} height={5.2 * k} r={0.8 * k} color="#d7dbe2" />
      ))}
      {/* the recessed spring grip */}
      <RoundedRect x={q.x + q.w / 2 - 0.1 * L.s} y={q.y + q.h * 0.55 - 2.5 * k} width={0.2 * L.s} height={5 * k} r={2 * k} color="#0b0c0f" />
      <Line p1={vec(q.x + q.w / 2 - 0.08 * L.s, q.y + q.h * 0.55)} p2={vec(q.x + q.w / 2 + 0.08 * L.s, q.y + q.h * 0.55)} color="#9aa0aa" strokeWidth={1.6 * k} strokeCap="round" />
      {[
        [q.x + cr * 0.8, q.y + cr * 0.8],
        [q.x + q.w - cr * 0.8, q.y + cr * 0.8],
        [q.x + cr * 0.8, q.y + q.h - cr * 0.8],
        [q.x + q.w - cr * 0.8, q.y + q.h - cr * 0.8],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={cr}>
          <RadialGradient c={vec(x - cr * 0.4, y - cr * 0.45)} r={cr * 1.6} colors={['#ffffff', '#b9bec7', '#5d626b']} />
        </Circle>
      ))}
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={1.5 * k} style="stroke" strokeWidth={0.9 * k} color="#0b0c0f" />
    </Group>
  );
}

/** A loudspeaker cabinet (front-on side view) of width w, height h at x, y (m). */
function Speaker({ L, x, y, w, h }: { L: StabLayout; x: number; y: number; w: number; h: number }) {
  return <Cabinet q={pr(L, { x, y, w, h })} k={L.ts} />;
}

/** A tripod stand: the two visible struts out to their rubber feet, the
 *  third strut toward the viewer, the hub collar with its locking knob, the
 *  center pole and the cabinet on top. */
function Tripod({ L, cx, footL, footR, top, hub = 0.38 }: { L: StabLayout; cx: number; footL: number; footR: number; top: number; hub?: number }) {
  // `hub` = where the legs join the pole. The legs keep their length, so a stand whose legs are not fully open
  // carries its hub higher (LEG BLOCKED).
  const k = L.ts;
  const P = (x: number, y: number) => ({ x: px(L, x), y: py(L, y) });
  const h = P(cx, hub);
  const feet = [P(footL, 0), P(footR, 0)];
  const front = P(cx + 0.06, 0);
  return (
    <Group>
      <Oval x={Math.min(feet[0].x, feet[1].x) - 2 * k} y={L.floorY - 1.6 * k} width={Math.abs(feet[1].x - feet[0].x) + 4 * k} height={3.6 * k} color="rgba(0,0,0,0.45)">
        <BlurMask blur={2 * k} style="normal" />
      </Oval>
      <Tube x0={h.x} y0={h.y} x1={front.x} y1={front.y} w={1.8} k={k} metal="#6b707a" />
      {feet.map((f, i) => (
        <Tube key={i} x0={h.x} y0={h.y} x1={f.x} y1={f.y} w={2.4} k={k} />
      ))}
      {[...feet, front].map((f, i) => (
        <RoundedRect key={`f${i}`} x={f.x - 2.4 * k} y={f.y - 1.8 * k} width={4.8 * k} height={1.8 * k} r={0.8 * k} color="#0b0c0f" />
      ))}
      <Tube x0={px(L, cx)} y0={py(L, hub - 0.16)} x1={px(L, cx)} y1={py(L, top)} w={3} k={k} metal="#a9aeb7" />
      <RoundedRect x={h.x - 3 * k} y={h.y - 4 * k} width={6 * k} height={8 * k} r={1.2 * k} color="#2c2f36" />
      <Circle cx={h.x + 4.4 * k} cy={h.y - 1 * k} r={1.8 * k} color="#1b1c20" />
      <RoundedRect x={px(L, cx) - 2.6 * k} y={py(L, top) - 0.5 * k} width={5.2 * k} height={4 * k} r={1 * k} color="#2c2f36" />
      <Speaker L={L} x={cx - 0.17} y={top} w={0.34} h={0.5} />
    </Group>
  );
}

/** A rolling rack case seen from the front (meters): the case shell, its
 *  two rack rails with their holes, four units with their panels (knobs,
 *  LEDs, handles), and its casters below. */
function RackCase({ L }: { L: StabLayout }) {
  const k = L.ts;
  const shell = { x: -0.3, y: 0.1, w: 0.56, h: 0.95 };
  const q = pr(L, shell);
  const railW = 0.035 * L.s;
  return (
    <Group>
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={2 * k}>
        <LinearGradient start={vec(q.x, q.y)} end={vec(q.x + q.w * 0.5, q.y + q.h)} colors={['#3a3d45', '#26282e', '#1b1c20']} />
      </RoundedRect>
      <RoundedRect x={q.x} y={q.y} width={q.w} height={q.h} r={2 * k} style="stroke" strokeWidth={1.4 * k} color="#9aa0aa" />
      {[px(L, -0.27), px(L, 0.23) - railW].map((x) => (
        <Group key={x}>
          <Rect x={x} y={q.y + 2 * k} width={railW} height={q.h - 4 * k} color="#8d929c" />
          <Path path={`M${x + railW / 2} ${q.y + 4 * k} L${x + railW / 2} ${q.y + q.h - 4 * k}`} style="stroke" strokeWidth={0.8 * k} color="#2a2c31">
            <DashPathEffect intervals={[0.8 * k, 2.2 * k]} />
          </Path>
        </Group>
      ))}
      {[0.25, 0.45, 0.65, 0.85].map((y, i) => {
        const u = { x: px(L, -0.26), y: py(L, y + 0.14), w: 0.48 * L.s, h: 0.14 * L.s };
        return (
          <Group key={y}>
            <Rect x={u.x} y={u.y} width={u.w} height={u.h}>
              <LinearGradient start={vec(0, u.y)} end={vec(0, u.y + u.h)} colors={['#3e424b', '#2e323a', '#23262c']} />
            </Rect>
            <Rect x={u.x} y={u.y} width={u.w} height={u.h} style="stroke" strokeWidth={0.5 * k} color="#0b0c0f" />
            {[0.3, 0.45, 0.6].map((t) => (
              <Circle key={t} cx={u.x + u.w * t} cy={u.y + u.h / 2} r={Math.min(2.2 * k, u.h * 0.22)} color="#14151a" />
            ))}
            <Circle cx={u.x + u.w * 0.8} cy={u.y + u.h / 2} r={1 * k} color={i === 1 ? '#ffb347' : '#5bb0ff'} />
            <Rect x={u.x + u.w * 0.06} y={u.y + u.h * 0.3} width={u.w * 0.14} height={u.h * 0.4} color="#0b1d2a" />
          </Group>
        );
      })}
      {[-0.22, 0.18].map((x) => {
        const c = { x: px(L, x), y: py(L, 0.05) };
        const r = 0.05 * L.s;
        return (
          <Group key={x}>
            <Rect x={c.x - r * 0.7} y={q.y + q.h} width={r * 1.4} height={c.y - (q.y + q.h)} color="#6b707a" />
            <Circle cx={c.x} cy={c.y} r={r} color="#0b0c0f" />
            <Circle cx={c.x} cy={c.y} r={r * 0.85}>
              <RadialGradient c={vec(c.x - r * 0.3, c.y - r * 0.35)} r={r} colors={['#4a4d55', '#1b1c20']} />
            </Circle>
            <Circle cx={c.x} cy={c.y} r={r * 0.35} color="#a9aeb8" />
          </Group>
        );
      })}
    </Group>
  );
}

function SceneArt({ L, st }: { L: StabLayout; st: StabilityStageState }) {
  const k = L.ts;
  const w = L.ox * 2;
  const s = st.s;
  const restrict = responseOf(s) === 'restrict' && HAZARD_SCENES.includes(s.scene as never);
  let art: ReactNode = null;
  switch (s.scene) {
    case 'approved':
      art = (
        <Group>
          <Floor L={L} w={w} />
          <Tripod L={L} cx={-0.1} footL={-0.6} footR={0.4} top={0.82} />
        </Group>
      );
      break;
    case 'stacked':
      art = (
        <Group>
          <Floor L={L} w={w} />
          <CaseSide L={L} m={{ x: -0.36, y: 0, w: 0.72, h: 0.66 }} />
          <Speaker L={L} x={-0.06} y={0.66} w={0.4} h={0.6} />
        </Group>
      );
      break;
    case 'leg_blocked':
      art = (
        <Group>
          <Floor L={L} w={w} />
          <CaseSide L={L} m={{ x: 0.0, y: 0, w: 0.58, h: 0.36 }} />
          {/* the legs of a stand open together: the case stops one, so both reach only 0.27 m (0.5 m when
              fully open) and the hub rides at 0.57 m, the same 0.63 m legs (owner answer R5, 2026-12-20) */}
          <Tripod L={L} cx={-0.3} footL={-0.57} footR={-0.03} top={0.82} hub={0.57} />
          <Circle cx={px(L, -0.03)} cy={py(L, 0)} r={6 * k} style="stroke" strokeWidth={1.4 * k} color={colors.amber} />
        </Group>
      );
      break;
    case 'rack_unbraked': {
      const deg = (-Math.atan2(0.12, 2.1) * 180) / Math.PI;
      const o = vec(px(L, 0), py(L, 0));
      art = (
        <Group origin={o} transform={[{ rotate: (-deg * Math.PI) / 180 }]}>
          <Line p1={vec(-w, L.floorY)} p2={vec(2 * w, L.floorY)} color={INK.floor} strokeWidth={1.6 * k} />
          <RackCase L={L} />
          <Path path={mk(`M${px(L, 0.4)} ${py(L, 0.5)} L${px(L, 0.75)} ${py(L, 0.5)} M${px(L, 0.75) - 6 * k} ${py(L, 0.5) - 4 * k} L${px(L, 0.75)} ${py(L, 0.5)} L${px(L, 0.75) - 6 * k} ${py(L, 0.5) + 4 * k}`)} style="stroke" strokeWidth={1.4 * k} color={colors.amber} />
        </Group>
      );
      break;
    }
    case 'public': {
      const foot = vec(px(L, -0.05), py(L, 0));
      art = (
        <Group>
          <Floor L={L} w={w} />
          <Rect x={px(L, 0.2)} y={L.floorY - audienceStripH(L)} width={0.82 * L.s} height={audienceStripH(L)} color="rgba(159,208,255,0.25)" />
          <Group origin={foot} transform={[{ rotate: (8 * Math.PI) / 180 }]}>
            <Tripod L={L} cx={-0.4} footL={-0.75} footR={-0.05} top={0.82} />
          </Group>
        </Group>
      );
      break;
    }
    default:
      art = <Floor L={L} w={w} />;
  }
  return (
    <Group>
      {art}
      {restrict ? (
        <RoundedRect x={px(L, -0.98)} y={py(L, 1.38)} width={1.96 * L.s} height={1.38 * L.s + 2 * k} r={3 * k} style="stroke" strokeWidth={1.6 * k} color={INK.restricted}>
          <DashPathEffect intervals={[6 * k, 4 * k]} />
        </RoundedRect>
      ) : null}
    </Group>
  );
}

/* ── the words ───────────────────────────────────────────────────────────── */

/** Each scene's words on the drawing: labels in the picture and the line under it. */
export const SCENE_WORDS: Readonly<Record<string, { tags: { text: string; x: number; y: number }[]; line: string }>> = {
  approved: { tags: [{ text: 'LEGS FULLY OPEN', x: 0.25, y: 0.5 }], line: 'APPROVED PAIRING · FIRM, LEVEL FLOOR' },
  stacked: { tags: [{ text: 'ROAD CASE', x: 0.42, y: 0.4 }], line: 'A ROAD CASE IS NOT A STAND · NO RATING' },
  // LEG BLOCKED starts just right of the pole, above the road case: the word LEG is over the circled foot.
  leg_blocked: { tags: [{ text: 'LEG BLOCKED', x: -0.16, y: 0.52 }], line: 'THE LEGS CANNOT OPEN FULLY · A NARROWER BASE' },
  rack_unbraked: { tags: [{ text: 'MAY ROLL', x: 0.4, y: 0.62 }], line: 'CASTER BRAKES OFF · A SLIGHT SLOPE' },
  public: { tags: [{ text: 'AUDIENCE AREA', x: 0.25, y: 0.2 }], line: 'A LEANING SPEAKER BESIDE THE AUDIENCE' },
};

function Words({ L, st, w }: { L: StabLayout; st: StabilityStageState; w: number }): ReactNode {
  const p = plateWords(st);
  const P = plateRects(L, p.left.text, p.right.text);
  const res = st.result;
  const s = st.s;
  const plateText = (r: R, pw: PlateWords) => (
    <View style={[styles.spot, styles.center, { left: r.x + 3 * L.ts, top: r.y, width: r.w - 6 * L.ts, height: r.h }]}>
      <Text allowFontScaling={false} {...fitValue(L.fs.plate)} style={{ color: pw.ink, fontFamily: pw.strong ? fonts.oswaldSemiBold : fonts.oswaldMedium, fontSize: L.fs.plate, lineHeight: L.fs.plate * 1.3, letterSpacing: 0.5 }}>
        {pw.text}
      </Text>
    </View>
  );
  const rowText = (y: number, text: string, align: 'left' | 'right' | 'center', x: number, width: number, color: string) => (
    <Text allowFontScaling={false} {...fitValue(L.fs.dim)} style={[styles.row, { left: x, top: y, width, height: L.rowH, lineHeight: L.rowH, fontSize: L.fs.dim, textAlign: align, color }]}>
      {text}
    </Text>
  );
  const parts = res.ok ? bodyParts(res.b, res.x) : null;
  const sceneW = s.scene ? SCENE_WORDS[s.scene] : null;
  const restrict = responseOf(s) === 'restrict' && !!s.scene && HAZARD_SCENES.includes(s.scene);
  // The words PIVOT EDGE never sit under the projection line (geometry.ts pivotLabel).
  const pivot = res.ok && res.placement === 'outside' ? pivotLabel(L, res.b, res.x, BODY.baseH) : null;
  return (
    <>
      <View style={[styles.spot, styles.center, { left: L.banner.x + 4 * L.ts, top: L.banner.y, width: L.banner.w - 8 * L.ts, height: L.banner.h }]}>
        <Text allowFontScaling={false} {...fitValue(L.fs.banner)} style={{ color: INK.print, fontFamily: fonts.barlowMedium, fontSize: L.fs.banner, lineHeight: L.fs.banner * 1.3 }}>
          {MODEL_BANNER}
        </Text>
      </View>
      {plateText(P.plateL, p.left)}
      {plateText(P.plateR, p.right)}

      {!s.scene && res.ok && parts ? (
        <>
          {rowText(L.rows.dimB, `b = ${fmtM(res.b)}`, 'right', 0, L.ox - 6 * L.ts, INK.edge)}
          {rowText(L.rows.dimX, `x = ${fmtM(Math.abs(res.x))}`, 'right', 0, L.ox - 6 * L.ts, INK.proj)}
          {axisLabelsFor(L).map((t) => (
            <Text allowFontScaling={false} key={t} {...fitValue(L.fs.axis)} style={[styles.row, { left: px(L, t) - 18 * L.ts, top: L.rows.axis, width: 36 * L.ts, height: L.rowH, lineHeight: L.rowH, fontSize: L.fs.axis, textAlign: 'center', color: INK.dim, fontFamily: fonts.mono }]}>
              {t === 0 ? '0 m' : `${t > 0 ? '' : '−'}${Math.abs(t)}`}
            </Text>
          ))}
          {s.condition !== 'none' ? (
            <View style={[styles.spot, styles.tag, { right: Math.max(4 * L.ts, w - (px(L, parts.load.x) - 4 * L.ts)), top: py(L, parts.load.y + parts.load.h) }]}>
              <Text allowFontScaling={false} {...fitValue(L.fs.axis)} style={{ color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: L.fs.axis, lineHeight: L.fs.axis * 1.3 }}>
                {CONDITION_LABEL[s.condition]}
              </Text>
            </View>
          ) : null}
          {pivot ? (
            <Text allowFontScaling={false} {...fitValue(L.fs.axis)} style={[styles.row, pivot.backing ? styles.backed : null, { left: pivot.left, top: pivot.top, width: pivot.width, height: pivot.height, lineHeight: pivot.height, fontSize: L.fs.axis, color: INK.outside, textAlign: pivot.align }]}>
              {PIVOT_TEXT}
            </Text>
          ) : null}
        </>
      ) : null}

      {sceneW ? (
        <>
          {sceneW.tags.map((t) => (
            <Text allowFontScaling={false} key={t.text} {...fitValue(L.fs.axis)} style={[styles.row, { left: px(L, t.x), top: py(L, t.y) - 6 * L.ts, width: Math.max(40, w - px(L, t.x) - 4 * L.ts), height: 12 * L.ts, lineHeight: 12 * L.ts, fontSize: L.fs.axis, color: INK.dim }]}>
              {t.text}
            </Text>
          ))}
          {rowText(L.rows.dimB, sceneW.line, 'center', 6 * L.ts, w - 12 * L.ts, INK.print)}
          {restrict ? rowText(L.rows.dimX, 'RESTRICTED AREA · PEOPLE KEPT OUT', 'center', 6 * L.ts, w - 12 * L.ts, colors.amber) : null}
        </>
      ) : null}
    </>
  );
}

/* ── the KEY's symbols (design 24 × 12) ──────────────────────────────────── */

function Swatch({ i, r }: { i: number; r: KR }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  switch (KEY_SYMBOLS[i]) {
    case 'edges':
      return (
        <Group transform={t}>
          <Rect x={3} y={7} width={18} height={3} color={INK.body} />
          <Line p1={vec(3, 3)} p2={vec(3, 12)} color={INK.edge} strokeWidth={1.4} />
          <Line p1={vec(21, 3)} p2={vec(21, 12)} color={INK.edge} strokeWidth={1.4} />
        </Group>
      );
    case 'com':
      return (
        <Group transform={t}>
          <Circle cx={12} cy={6} r={4} style="stroke" strokeWidth={1.3} color={INK.com} />
          <Circle cx={12} cy={6} r={1.6} color={INK.com} />
        </Group>
      );
    case 'projection':
      return (
        <Group transform={t}>
          <Line p1={vec(12, 0.5)} p2={vec(12, 11.5)} color={INK.proj} strokeWidth={1.2}>
            <DashPathEffect intervals={[2.5, 2]} />
          </Line>
        </Group>
      );
    case 'offset':
      return null; // the letter is the symbol
    case 'placement':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={2} width={22} height={8} r={1.5} style="stroke" strokeWidth={1} color={INK.inside} />
        </Group>
      );
    case 'condition':
      return (
        <Group transform={t}>
          <RoundedRect x={3} y={2.5} width={18} height={7} r={1.5} style="stroke" strokeWidth={1} color={colors.amber} />
        </Group>
      );
    case 'hold':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={1.5} width={22} height={9} r={1.5} color="#14161a" />
          <RoundedRect x={1} y={1.5} width={22} height={9} r={1.5} style="stroke" strokeWidth={1.4} color={INK.hold} />
        </Group>
      );
    case 'restricted':
      return (
        <Group transform={t}>
          <RoundedRect x={1.5} y={1.5} width={21} height={9} r={1.5} style="stroke" strokeWidth={1.2} color={INK.restricted}>
            <DashPathEffect intervals={[3, 2]} />
          </RoundedRect>
        </Group>
      );
    case 'banner':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={2} width={22} height={8} r={1.5} color="#15171c" />
          <RoundedRect x={1} y={2} width={22} height={8} r={1.5} style="stroke" strokeWidth={0.7} color="#6b707b" />
          <Line p1={vec(4, 6)} p2={vec(20, 6)} color={INK.print} strokeWidth={1} />
        </Group>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { position: 'absolute', fontFamily: fonts.oswaldMedium },
  backed: { backgroundColor: INK.glass },
  tag: { borderWidth: 1, borderColor: colors.amber, borderRadius: 3, paddingHorizontal: 3, backgroundColor: 'rgba(11,12,15,0.85)' },
});
