/**
 * Lesson 3 power distribution — HOW IT LOOKS (charter §2 layer 3). The Rack
 * Unit's stage for Lesson 3: the drawing over its KEY, inline and in FULL
 * SCREEN (a drawing always carries its key).
 *
 * Per circuit (A above, B below): its BREAKER and title, the circuit's
 * wiring, the EXISTING load already on it (A: 2 A; B: none), the outlet → the
 * rated CORD → the STRIP / rack DISTRIBUTION, the EQUIPMENT CARDS placed on
 * it (name and nameplate amps), and a METER beside it: the engine's total
 * against the weakest rating in the path, a bar with the limit marked, and
 * the engine's verdict words — WITHIN THE STATED RATINGS, EXCEEDS or NOT
 * VERIFIED. Never "safe", and never green. With UPSTREAM UNKNOWN the meter
 * shows NOT VERIFIED and no total, and each circuit carries a "? UNKNOWN"
 * tag: what else is on it is not known.
 *
 * The ratings that equal the weakest rating in the path wear the WEAKEST
 * ring. Nothing moves on this stage. Words are React Native Text at ≥ 9 pt
 * (geometry.ts lays them out in points).
 */
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { L03_EQUIPMENT, VERDICT_LABEL, type CircuitResult } from '../../engine/evaluateDistribution';
import { stageSplit, type Rect as KR } from '../keyStripA/geometry';
import { keyLineW } from '../sharedB/textWidth';
import { KeyStripA } from '../keyStripA/scene';
import { Jacket, JACKET, Led, Recess, RoundRecess, Screw, Shadow } from '../sharedB/finish';
import { CARD_NAME, KEY_SYMBOLS, METER_FULL_A, PART_SHORT, fmtA, keyHere, pathParts, type CircuitId, type StripB, type Upstream } from './model';
import { NEED_COMPACT_H, distLayout, laneTags, meterShares, type DistLayout, type LaneBox, type Rect as R } from './geometry';

const INK = {
  glass: '#0b0c0f',
  print: '#e9eaee',
  dim: '#a6a8b0',
  amber: colors.amber,
  /** within the stated ratings: a neutral blue, never green */
  within: '#8fb8ff',
  exceeds: '#ff6b5e',
  unknown: colors.amber,
  sel: '#7fd4ff',
};

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

export type DistStageState = {
  /** The engine's result per circuit (null = refused: no numbers drawn). */
  circuits: Readonly<Record<CircuitId, CircuitResult | null>>;
  stripB: StripB;
  upstream: Upstream;
  /** The selected card (tray), outlined. */
  selected: string | null;
  keyItems: readonly string[];
  summary: string;
};

/** `picked`: the circuit the CIRCUIT key is on (where the next card tapped goes). Its CIRCUIT tag wears the
 *  selection ring. Left out, the drawing is as it was. Pass-1 redo G-ART2-018. */
export function DistributionStage({ w, h, st, picked }: { w: number; h: number; st: DistStageState; picked?: CircuitId }) {
  const ts = useStageTextScale();
  // The key never covers the drawing: the scene keeps what COMPACT needs.
  const S = useMemo(() => stageSplit(w, h, ts, st.keyItems.length, st.keyItems, NEED_COMPACT_H, keyLineW), [w, h, ts, st.keyItems]);
  const anyPlaced = (['A', 'B'] as const).some((c) => (st.circuits[c]?.equipmentIds.length ?? 0) > 0);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id="ge.03.drawing" style={{ width: w, height: S.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={st.summary} style={{ width: w, height: S.scene.h, overflow: 'hidden' }}>
          <DistScene w={w} h={S.scene.h} st={st} picked={picked} />
        </View>
      </WalkAnchor>
      <WalkAnchor id="ge.03.key" style={{ width: w, height: S.key.shown }}>
        <KeyStripA
          w={w}
          layout={S.layout}
          shown={S.key.shown}
          ts={ts}
          items={st.keyItems}
          swatch={(i, r) => <Swatch i={i} r={r} />}
          here={(i) => keyHere(KEY_SYMBOLS[i], st.upstream, anyPlaced)}
          letter={(i) => (KEY_SYMBOLS[i] === 'circuitTag' ? { text: 'A/B', color: INK.amber } : KEY_SYMBOLS[i] === 'notVerified' ? { text: '?', color: INK.unknown } : null)}
          note="DIM LINES: NOT IN THE DRAWING NOW"
        />
      </WalkAnchor>
    </View>
  );
}

function DistScene({ w, h, st, picked }: { w: number; h: number; st: DistStageState; picked?: CircuitId }) {
  const L = useMemo(() => distLayout(w, h), [w, h]);
  const mA = L.lanes.A.meter;
  const mB = L.lanes.B.meter;
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        {(['A', 'B'] as const).map((c) => (
          <LaneArt key={c} c={c} box={L.lanes[c]} L={L} st={st} />
        ))}
      </Canvas>
      {(['A', 'B'] as const).map((c) => (
        <LaneWords key={c} c={c} box={L.lanes[c]} L={L} st={st} picked={picked === c} />
      ))}
      {/* the meters: one named spot for both (they share the right column) */}
      <WalkAnchor id="ge.03.meter" style={[styles.spot, { left: mA.x, top: mA.y, width: mA.w, height: mB.y + mB.h - mA.y }]}>
        <View />
      </WalkAnchor>
    </View>
  );
}

/* ── the Skia parts of one circuit ───────────────────────────────────────── */

function LaneArt({ c, box, L, st }: { c: CircuitId; box: LaneBox; L: DistLayout; st: DistStageState }) {
  const k = L.k;
  const r = st.circuits[c];
  const placed = r?.equipmentIds ?? [];
  const b = box.breaker;
  const hasExisting = c === 'A';
  const unknown = st.upstream === 'unknown';
  const firstUnknownSlot = hasExisting ? 1 : 0;
  const stripPart = pathParts(c, st.stripB)[2];
  const o = box.outlet;
  const cordX = o.x + o.w / 2;
  return (
    <Group>
      {/* the breaker: a molded panel breaker, its toggle in a slot, the
          circuit's wire leaving its terminal */}
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={1.5 * k} blur={1.6 * k} dx={0.8 * k} dy={1.2 * k} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5 * k}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h)} colors={['#52565e', '#2c2f35', '#17191d']} />
      </RoundedRect>
      <Line p1={vec(b.x + 0.8 * k, b.y + 0.6 * k)} p2={vec(b.x + b.w - 0.8 * k, b.y + 0.6 * k)} color="rgba(255,255,255,0.25)" strokeWidth={0.5 * k} />
      <Recess x={b.x + b.w * 0.24} y={b.y + b.h * 0.14} w={b.w * 0.52} h={b.h * 0.5} r={0.8 * k} />
      <RoundedRect x={b.x + b.w * 0.3} y={b.y + b.h * 0.16} width={b.w * 0.4} height={b.h * 0.3} r={0.8 * k}>
        <LinearGradient start={vec(b.x + b.w * 0.3, 0)} end={vec(b.x + b.w * 0.7, 0)} colors={['#f2f3f5', '#b9bdc5', '#7d8189']} />
      </RoundedRect>
      <Line p1={vec(b.x + b.w * 0.25, b.y + b.h * 0.78)} p2={vec(b.x + b.w * 0.75, b.y + b.h * 0.78)} color="rgba(255,255,255,0.4)" strokeWidth={0.6 * k} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5 * k} style="stroke" strokeWidth={0.6 * k} color="#08090b" />
      {/* the circuit's wiring: one insulated run along the lane */}
      <Path path={mk(`M${box.busX0} ${b.y + b.h} L${box.busX0} ${box.busY} L${cordX} ${box.busY}`)} style="stroke" strokeWidth={2.2 * k} strokeJoin="round" color="#26282d" />
      <Path path={mk(`M${box.busX0} ${b.y + b.h} L${box.busX0} ${box.busY} L${cordX} ${box.busY}`)} style="stroke" strokeWidth={1.4 * k} strokeJoin="round" color="#b9bdc5" />
      <Path path={mk(`M${box.busX0 - 0.3 * k} ${b.y + b.h} L${box.busX0 - 0.3 * k} ${box.busY - 0.3 * k} L${cordX} ${box.busY - 0.3 * k}`)} style="stroke" strokeWidth={0.45 * k} strokeJoin="round" color="rgba(255,255,255,0.7)" />
      {/* drops to the existing-load column */}
      {hasExisting || unknown ? <Line p1={vec(box.exDropX, box.busY)} p2={vec(box.exDropX, box.ex[0].y)} color="#9a9ea6" strokeWidth={1.2 * k} /> : null}
      {hasExisting ? <ExistingCard r={box.ex[0]} k={k} /> : null}
      {unknown ? (
        <Group>
          {firstUnknownSlot === 1 ? <Line p1={vec(box.exDropX, box.ex[0].y + box.ex[0].h)} p2={vec(box.exDropX, box.ex[1].y)} color="#9a9ea6" strokeWidth={1.2 * k} /> : null}
          <UnknownCard r={box.ex[firstUnknownSlot]} k={k} />
        </Group>
      ) : null}
      {/* the rated cord, from the outlet down to the strip */}
      <Jacket d={`M${cordX} ${o.y + o.h} L${cordX} ${box.strip.y + 1 * k}`} w={2.6 * k} ink={JACKET.black} cap="butt" />
      {/* the outlet: an ivory receptacle face, two slots and the ground hole */}
      <Shadow x={o.x} y={o.y} w={o.w} h={o.h} r={1.2 * k} blur={1.2 * k} dx={0.6 * k} dy={1 * k} />
      <RoundedRect x={o.x} y={o.y} width={o.w} height={o.h} r={1.2 * k}>
        <LinearGradient start={vec(o.x, o.y)} end={vec(o.x + o.w * 0.4, o.y + o.h)} colors={['#fbf9f4', '#e7e3da', '#c9c3b6']} />
      </RoundedRect>
      <RoundedRect x={o.x} y={o.y} width={o.w} height={o.h} r={1.2 * k} style="stroke" strokeWidth={0.4 * k} color="#7d776a" />
      <Recess x={o.x + o.w * 0.26} y={o.y + o.h * 0.18} w={0.8 * k} h={o.h * 0.4} r={0.2 * k} />
      <Recess x={o.x + o.w * 0.66} y={o.y + o.h * 0.14} w={0.8 * k} h={o.h * 0.48} r={0.2 * k} />
      <RoundRecess cx={o.x + o.w / 2} cy={o.y + o.h * 0.76} r={0.7 * k} />
      {/* the strip / rack distribution, with its sockets */}
      <StripBody r={box.strip} k={k} rack={stripPart.part === 'distribution'} />
      {/* the equipment cards on it: each on its own short cord. Every cord is drawn BEFORE any card, so the
          cord of a second-row card runs behind the first-row card above it and never down its face (pass-1
          redo G-ART2-011: it was drawn after that card, through the middle of it). */}
      {placed.map((id, i) => {
        const cell = box.cells[i];
        if (!cell) return null;
        return (
          <Group key={`cord-${id}`}>
            <Line p1={vec(cell.x + cell.w / 2, box.strip.y + box.strip.h)} p2={vec(cell.x + cell.w / 2, cell.y)} color="#15161a" strokeWidth={1.8 * k} />
            <Line p1={vec(cell.x + cell.w / 2 - 0.3 * k, box.strip.y + box.strip.h)} p2={vec(cell.x + cell.w / 2 - 0.3 * k, cell.y)} color="#5d616a" strokeWidth={0.5 * k} />
          </Group>
        );
      })}
      {placed.map((id, i) => {
        const cell = box.cells[i];
        if (!cell) return null;
        const sel = st.selected === id;
        return (
          <Group key={id}>
            <Shadow x={cell.x} y={cell.y} w={cell.w} h={cell.h} r={3 * k} blur={1.8 * k} dx={0.8 * k} dy={1.4 * k} />
            <RoundedRect x={cell.x} y={cell.y} width={cell.w} height={cell.h} r={3 * k}>
              <LinearGradient start={vec(cell.x, cell.y)} end={vec(cell.x, cell.y + cell.h)} colors={['#22252b', '#15171b', '#101115']} />
            </RoundedRect>
            <Line p1={vec(cell.x + 3 * k, cell.y + 0.7 * k)} p2={vec(cell.x + cell.w - 3 * k, cell.y + 0.7 * k)} color="rgba(255,255,255,0.12)" strokeWidth={0.6 * k} />
            <RoundedRect x={cell.x} y={cell.y} width={cell.w} height={cell.h} r={3 * k} style="stroke" strokeWidth={(sel ? 1.6 : 0.8) * k} color={sel ? INK.sel : '#3a3d44'} />
          </Group>
        );
      })}
      <MeterArt box={box} r={r} unknown={unknown} k={k} />
    </Group>
  );
}

function ExistingCard({ r, k }: { r: R; k: number }) {
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} color="#1a1712" />
      <Hatch r={r} k={k} color="rgba(255,198,77,0.16)" />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} style="stroke" strokeWidth={1 * k} color="rgba(255,198,77,0.7)">
        <DashPathEffect intervals={[3 * k, 2 * k]} />
      </RoundedRect>
    </Group>
  );
}

function UnknownCard({ r, k }: { r: R; k: number }) {
  return (
    <Group>
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} color="#1d1708" />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={3 * k} style="stroke" strokeWidth={1.2 * k} color={INK.unknown}>
        <DashPathEffect intervals={[2 * k, 2 * k]} />
      </RoundedRect>
    </Group>
  );
}

function Hatch({ r, k, color }: { r: R; k: number; color: string }) {
  const d = useMemo(() => {
    let s = '';
    for (let x = r.x - r.h; x < r.x + r.w; x += 5 * k) {
      const x0 = Math.max(r.x, x);
      const y0 = r.y + r.h - (x0 - x);
      const x1 = Math.min(r.x + r.w, x + r.h);
      const y1 = r.y + r.h - (x1 - x);
      s += `M${x0} ${y0} L${x1} ${y1} `;
    }
    return mk(s);
  }, [r.x, r.y, r.w, r.h, k]);
  return <Path path={d} style="stroke" strokeWidth={0.8 * k} color={color} />;
}

function StripBody({ r, k, rack }: { r: R; k: number; rack: boolean }) {
  const n = Math.max(4, Math.floor(r.w / (16 * k)));
  const rr = (rack ? 1.5 : 3) * k;
  return (
    <Group>
      <Shadow x={r.x} y={r.y} w={r.w} h={r.h} r={rr} blur={2 * k} dx={1 * k} dy={1.6 * k} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={rr}>
        <LinearGradient start={vec(0, r.y)} end={vec(0, r.y + r.h)} colors={rack ? ['#4a4e56', '#2c2f35', '#1b1d21'] : ['#3c3f46', '#25272c', '#151619']} />
      </RoundedRect>
      <Line p1={vec(r.x + rr, r.y + 0.6 * k)} p2={vec(r.x + r.w - rr, r.y + 0.6 * k)} color="rgba(255,255,255,0.2)" strokeWidth={0.6 * k} />
      <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={rr} style="stroke" strokeWidth={0.8 * k} color="#6b6f77" />
      {rack ? (
        // rack distribution: the rack ears and their screws
        [r.x + 4 * k, r.x + r.w - 4 * k].map((x) => <Screw key={x} x={x} y={r.y + r.h / 2} r={1.6 * k} />)
      ) : (
        // a power strip: its lit switch at the cord end
        <Group>
          <RoundedRect x={r.x + 2.5 * k} y={r.y + 2.5 * k} width={5 * k} height={r.h - 5 * k} r={1 * k} color="#5a1410" />
          <RoundedRect x={r.x + 3 * k} y={r.y + 3 * k} width={4 * k} height={(r.h - 6 * k) / 2} r={0.8 * k} color="#e2483a" />
          <Led x={r.x + r.w - 4 * k} y={r.y + 3.4 * k} r={0.9 * k} color="#ff8a7a" />
        </Group>
      )}
      {/* sockets along the bottom edge, behind the label: slots and ground holes */}
      {Array.from({ length: n }, (_, i) => {
        const cx = r.x + ((i + 0.5) * r.w) / n;
        return (
          <Group key={i}>
            <RoundedRect x={cx - 3 * k} y={r.y + r.h - 3.6 * k} width={6 * k} height={3 * k} r={1 * k} color="#0b0c0f" />
            <Line p1={vec(cx - 3 * k, r.y + r.h - 0.5 * k)} p2={vec(cx + 3 * k, r.y + r.h - 0.5 * k)} color="rgba(255,255,255,0.12)" strokeWidth={0.4 * k} />
          </Group>
        );
      })}
    </Group>
  );
}

function MeterArt({ box, r, unknown, k }: { box: LaneBox; r: CircuitResult | null; unknown: boolean; k: number }) {
  const m = box.meter;
  const bar = box.m.bar;
  const verdictInk = !r ? INK.dim : r.verdict === 'exceeds' ? INK.exceeds : r.verdict === 'not_verified' ? INK.unknown : INK.within;
  const sh = r && r.totalA != null ? meterShares(r.totalA, r.limitingRatingA, METER_FULL_A) : null;
  const tick = r ? meterShares(0, r.limitingRatingA, METER_FULL_A).tick : 0;
  // The bar's printed scale: a tick every 5 A of its 25 A full scale.
  const scale = Array.from({ length: METER_FULL_A / 5 + 1 }, (_, i) => meterShares(0, i * 5, METER_FULL_A).tick);
  return (
    <Group>
      {/* the meter: a raised bezel around a dark recessed face */}
      <Shadow x={m.x} y={m.y} w={m.w} h={m.h} r={4 * k} blur={2.4 * k} dx={1 * k} dy={1.8 * k} />
      <RoundedRect x={m.x} y={m.y} width={m.w} height={m.h} r={4 * k}>
        <LinearGradient start={vec(m.x, m.y)} end={vec(m.x, m.y + m.h)} colors={['#2a2d33', '#16181c', '#0e1013']} />
      </RoundedRect>
      <RoundedRect x={m.x + 2 * k} y={m.y + 2 * k} width={m.w - 4 * k} height={m.h - 4 * k} r={3 * k}>
        <LinearGradient start={vec(0, m.y)} end={vec(0, m.y + m.h)} colors={['#07080a', '#0e1013']} />
      </RoundedRect>
      <RoundedRect x={m.x + 0.5 * k} y={m.y + 0.5 * k} width={m.w - 1 * k} height={m.h - 1 * k} r={4 * k} style="stroke" strokeWidth={0.6 * k} color="rgba(255,255,255,0.14)" />
      <RoundedRect x={m.x} y={m.y} width={m.w} height={m.h} r={4 * k} style="stroke" strokeWidth={(r?.verdict === 'exceeds' ? 1.4 : 0.8) * k} color={r?.verdict === 'exceeds' ? INK.exceeds : '#2c3038'} />
      <Recess x={bar.x} y={bar.y} w={bar.w} h={bar.h} r={1.5 * k} fill="#05070a" />
      {sh ? (
        <RoundedRect x={bar.x} y={bar.y} width={bar.w * sh.fill} height={bar.h} r={1.5 * k}>
          <LinearGradient start={vec(0, bar.y)} end={vec(0, bar.y + bar.h)} colors={['#ffffff', verdictInk, verdictInk]} positions={[0, 0.35, 1]} />
        </RoundedRect>
      ) : null}
      {unknown ? <Hatch r={bar} k={k} color="rgba(255,198,77,0.55)" /> : null}
      {scale.map((f, i) => (
        <Line key={i} p1={vec(bar.x + bar.w * f, bar.y + bar.h + 1 * k)} p2={vec(bar.x + bar.w * f, bar.y + bar.h + (i % 5 === 0 ? 3 : 2) * k)} color="#6b6f77" strokeWidth={0.6 * k} />
      ))}
      {r ? <Line p1={vec(bar.x + bar.w * tick, bar.y - 2.5 * k)} p2={vec(bar.x + bar.w * tick, bar.y + bar.h + 1 * k)} color={INK.print} strokeWidth={1.4 * k} /> : null}
    </Group>
  );
}

/* ── the words of one circuit ────────────────────────────────────────────── */

function Tag({ text, weakest, fs, style }: { text: string; weakest: boolean; fs: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.tag, weakest && styles.tagWeak, style]}>
      <Text allowFontScaling={false} {...fitValue(fs)} style={{ color: weakest ? INK.amber : INK.print, fontFamily: fonts.oswaldMedium, fontSize: fs, lineHeight: fs * 1.25, letterSpacing: 0.4 }}>
        {text}
      </Text>
    </View>
  );
}

function LaneWords({ c, box, L, st, picked = false }: { c: CircuitId; box: LaneBox; L: DistLayout; st: DistStageState; picked?: boolean }): ReactNode {
  const r = st.circuits[c];
  const fs = L.fs;
  const parts = pathParts(c, st.stripB);
  const limit = r?.limitingRatingA ?? Math.min(...parts.map((p) => p.ratingA));
  const weak = (a: number) => a === limit;
  const unknown = st.upstream === 'unknown';
  const full = L.mode === 'full';
  const placed = r?.equipmentIds ?? [];
  const exA = c === 'A';
  const unknownSlot = exA ? 1 : 0;
  const verdict = r ? VERDICT_LABEL[r.verdict] : 'NO VALUE';
  const verdictInk = !r ? INK.dim : r.verdict === 'exceeds' ? INK.exceeds : r.verdict === 'not_verified' ? INK.unknown : INK.within;
  const m = box.meter;
  const brk = parts[0];
  const cord = parts[1];
  const strip = parts[2];
  // Where the tags sit: the strip's tag beside the cord's tag, never over it (geometry laneTags).
  const T = laneTags(L, box, {
    circuit: `CIRCUIT ${c}`,
    breaker: `${brk.label} ${fmtA(brk.ratingA)}`,
    cord: `${cord.label} ${fmtA(cord.ratingA)}`,
    strip: `${strip.label} ${fmtA(strip.ratingA)}`,
    stripShort: `${PART_SHORT[strip.part]} ${fmtA(strip.ratingA)}`,
  });
  return (
    <>
      {/* head: the circuit's tag and its breaker rating */}
      <View style={[styles.row, { left: box.title.x, top: box.title.y - fs.title * 0.7, width: box.titleW, gap: 5 * L.k }]}>
        <Tag text={`CIRCUIT ${c}`} weakest={false} fs={fs.title} style={[styles.circuitTag, picked && styles.circuitPicked]} />
        <Tag text={`${brk.label} ${fmtA(brk.ratingA)}`} weakest={weak(brk.ratingA)} fs={fs.part} />
      </View>
      <View style={[styles.abs, { left: T.cord.x, top: T.cord.y }]}>
        <Tag text={`${cord.label} ${fmtA(cord.ratingA)}`} weakest={weak(cord.ratingA)} fs={fs.part} />
      </View>
      {/* as tall as the tag, not the strip: a shorter box made Android shrink the rating to about 4 pt */}
      <View style={[styles.abs, styles.center, { left: T.stripArea.x, top: T.strip.y - 1, width: T.stripArea.w, height: T.strip.h + 2 }]}>
        <Tag text={T.stripText} weakest={weak(strip.ratingA)} fs={fs.part} style={styles.stripTag} />
      </View>

      {/* the existing-load column */}
      {exA ? <CardText r={box.ex[0]} name="EXISTING" amps="2 A" fs={fs} full={full} ink={INK.amber} /> : !unknown ? <CardText r={box.ex[0]} name="NO OTHER" amps="LOADS" fs={fs} full={full} ink={INK.dim} plain /> : null}
      {/* COMPACT: one 9 pt line in the column, so the tag reads "? UNKNOWN" (the key spells it out). */}
      {unknown ? <CardText r={box.ex[unknownSlot]} name="? UNKNOWN" amps={full ? 'LOADS' : ''} fs={fs} full={full} ink={INK.unknown} /> : null}

      {/* the equipment cards */}
      {placed.map((id, i) => {
        const cell = box.cells[i];
        const e = L03_EQUIPMENT.find((x) => x.id === id);
        if (!cell || !e) return null;
        return <CardText key={id} r={cell} name={full && cell.w >= 62 * L.k ? CARD_NAME[id].full : CARD_NAME[id].short} amps={fmtA(e.amps)} fs={fs} full={full} ink={INK.print} />;
      })}

      {/* the meter */}
      <Text allowFontScaling={false} {...fitValue(fs.meterTitle)} style={[styles.meterLine, { left: m.x, top: box.m.title - fs.meterTitle * 0.7, width: m.w, fontSize: fs.meterTitle, lineHeight: fs.meterTitle * 1.3, color: INK.dim, fontFamily: fonts.oswaldMedium }]}>
        {`METER ${c} · TOTAL`}
      </Text>
      {/* an unknown total is a dash; the verdict line below says NOT VERIFIED, once (owner answer R12, 2026-12-20) */}
      <Text allowFontScaling={false} {...fitValue(r ? fs.total : fs.meterText * 1.15)} style={[styles.meterLine, r ? { left: m.x, top: box.m.total - fs.total * 0.7, width: m.w, fontSize: fs.total, lineHeight: fs.total * 1.3, color: verdictInk, fontFamily: fonts.mono } : { left: m.x, top: box.m.total - fs.meterText * 0.8, width: m.w, fontSize: fs.meterText * 1.15, lineHeight: fs.meterText * 1.5, color: INK.unknown, fontFamily: fonts.oswaldSemiBold }]}>
        {r ? (r.totalA != null ? fmtA(r.totalA) : '—') : 'NO VALUE'}
      </Text>
      <Text allowFontScaling={false} {...fitValue(fs.meterText)} style={[styles.meterLine, { left: m.x, top: box.m.limit - fs.meterText * 0.7, width: m.w, fontSize: fs.meterText, lineHeight: fs.meterText * 1.3, color: INK.print, fontFamily: fonts.oswaldMedium }]}>
        {`LIMIT ${fmtA(limit)} · ${r?.limitedBy === 'strip' ? 'STRIP' : 'CIRCUIT'}`}
      </Text>
      <Text allowFontScaling={false} numberOfLines={2} style={[styles.meterLine, { left: m.x + 3 * L.k, top: box.m.verdictTop, width: m.w - 6 * L.k, fontSize: fs.meterText, lineHeight: fs.meterText * 1.25, color: verdictInk, fontFamily: fonts.oswaldSemiBold }]}>
        {verdict}
      </Text>
    </>
  );
}

function CardText({ r, name, amps, fs, full, ink, plain = false }: { r: R; name: string; amps: string; fs: DistLayout['fs']; full: boolean; ink: string; plain?: boolean }) {
  if (!full) {
    return (
      <View style={[styles.abs, styles.center, { left: r.x + 2, top: r.y, width: r.w - 4, height: r.h }]}>
        <Text allowFontScaling={false} {...fitValue(fs.card)} style={{ color: ink, fontFamily: fonts.oswaldMedium, fontSize: fs.card, lineHeight: fs.card * 1.2 }}>
          {`${name} ${amps}`.trim()}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.abs, styles.center, { left: r.x + 2, top: r.y, width: r.w - 4, height: r.h }]}>
      <Text allowFontScaling={false} {...fitValue(fs.card)} style={{ color: ink, fontFamily: fonts.oswaldMedium, fontSize: fs.card, lineHeight: fs.card * 1.18 }}>
        {name}
      </Text>
      <Text allowFontScaling={false} {...fitValue(fs.cardAmps)} style={{ color: plain ? ink : INK.amber, fontFamily: plain ? fonts.oswaldMedium : fonts.mono, fontSize: fs.cardAmps, lineHeight: fs.cardAmps * 1.18 }}>
        {amps}
      </Text>
    </View>
  );
}

/* ── the KEY's symbols (design 24 × 12) ──────────────────────────────────── */

function Swatch({ i, r }: { i: number; r: KR }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  switch (KEY_SYMBOLS[i]) {
    case 'breaker':
      return (
        <Group transform={t}>
          <RoundedRect x={8} y={0.5} width={8} height={11} r={1} color="#3a3d43" />
          <RoundedRect x={10.2} y={2.4} width={3.6} height={4.4} r={0.7} color="#d7dae0" />
        </Group>
      );
    case 'circuitTag':
      return null; // the tag's letters are the symbol (drawn as text)
    case 'cord':
      return (
        <Group transform={t}>
          <RoundedRect x={0.5} y={3.5} width={5} height={5} r={1} color="#e7e3da" />
          <Line p1={vec(5.5, 6)} p2={vec(24, 6)} color="#2a2d33" strokeWidth={2.6} />
        </Group>
      );
    case 'strip':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={3} width={22} height={6} r={2} color="#2f3237" />
          {[5, 10, 15, 20].map((x) => (
            <Rect key={x} x={x - 1.4} y={6.4} width={2.8} height={1.6} color="#0b0c0f" />
          ))}
        </Group>
      );
    case 'card':
      return (
        <Group transform={t}>
          <RoundedRect x={4} y={0.5} width={16} height={11} r={1.8} color="#15171b" />
          <RoundedRect x={4} y={0.5} width={16} height={11} r={1.8} style="stroke" strokeWidth={0.7} color="#5a5e66" />
          <Line p1={vec(7, 4)} p2={vec(17, 4)} color="#e9eaee" strokeWidth={1} />
          <Line p1={vec(9, 8)} p2={vec(15, 8)} color={colors.amber} strokeWidth={1} />
        </Group>
      );
    case 'existing':
      return (
        <Group transform={t}>
          <RoundedRect x={4} y={0.5} width={16} height={11} r={1.8} color="#1a1712" />
          <RoundedRect x={4} y={0.5} width={16} height={11} r={1.8} style="stroke" strokeWidth={0.8} color="rgba(255,198,77,0.8)">
            <DashPathEffect intervals={[2, 1.5]} />
          </RoundedRect>
        </Group>
      );
    case 'weakest':
      return (
        <Group transform={t}>
          <RoundedRect x={2} y={1.5} width={20} height={9} r={2} style="stroke" strokeWidth={1.3} color={colors.amber} />
        </Group>
      );
    case 'total':
      return (
        <Group transform={t}>
          <RoundedRect x={1} y={4} width={22} height={4} r={1} color="#05070a" />
          <RoundedRect x={1} y={4} width={13} height={4} r={1} color={INK.within} />
          <Line p1={vec(17, 2)} p2={vec(17, 10)} color="#e9eaee" strokeWidth={1.2} />
        </Group>
      );
    case 'notVerified':
      return (
        <Group transform={t}>
          <RoundedRect x={3} y={0.5} width={18} height={11} r={1.8} style="stroke" strokeWidth={1} color={INK.unknown}>
            <DashPathEffect intervals={[1.6, 1.6]} />
          </RoundedRect>
        </Group>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  abs: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'center' },
  tag: { borderRadius: 3, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 3, flexShrink: 1 },
  tagWeak: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,0.08)' },
  circuitTag: { backgroundColor: 'rgba(255,198,77,0.14)', borderColor: 'rgba(255,198,77,0.35)' },
  // The picked circuit: the selection ring a selected card wears (the same ink, twice the ring). The -1 margin
  // keeps the tag's place in the row, so nothing beside it moves.
  circuitPicked: { borderColor: INK.sel, borderWidth: 2, margin: -1 },
  stripTag: { backgroundColor: 'rgba(11,12,15,0.75)', paddingVertical: 0 },
  meterLine: { position: 'absolute', textAlign: 'center' },
});
