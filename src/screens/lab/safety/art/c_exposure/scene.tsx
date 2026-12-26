/**
 * Lesson 2 — the Daily Sound Exposure Planner's drawing (the Rack Unit's
 * stage), over its KEY, inline and in FULL SCREEN (a drawing always carries
 * its key: the Grounding lab's KeyStripA, the lesson's figure.key in order).
 *
 * A shift timeline as a waterfall: each segment's column shows its share as
 * a bar from the running total before it to the running total after it, and
 * the TOTAL column the whole day's sum against the 100 % line. Under every
 * column, in words: its name, level, duration and share — nothing is told by
 * color alone. A quiet break is a hatched slab on the running line (below the
 * model's range: not counted, never "0 % risk"); an unmeasured segment is a
 * dashed "?" box and the total reads PARTIAL. The model banner says, once,
 * what this is: a recommended occupational exposure model, not a legal
 * compliance meter. Static: nothing moves, no sound. Words are React Native
 * Text at ≥ 9 pt over a Skia canvas.
 */
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurMask, Canvas, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { keyTextW, stageSplit, type Rect as KR } from '../../../grounding/art/keyStripA/geometry';
import { KeyStripA } from '../../../grounding/art/keyStripA/scene';
import { fmtDba, fmtPct, fmtTime, runningPct, MODEL_MIN_DBA, type DoseResult } from '../../engine/exposure';
import { KEY_SYMBOLS, keyHere, type Plan } from './model';
import { BANNER_TEXT, NEED_H, expLayout, fitForm, levelForms, timeForms, unknownBox, yOf, type ExpLayout } from './geometry';

const INK = {
  glass: '#0b0c0f',
  print: '#e9eaee',
  dim: '#a6a8b0',
  grid: '#2a2d34',
  bar: '#6f9fe0',
  total: '#d9a640',
  line100: '#f1f2f5',
  hatch: 'rgba(200,204,212,0.55)',
  unknown: colors.amber,
  sel: '#7fd4ff',
};

const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

export type ExposureStageState = {
  plan: Plan;
  dose: DoseResult;
  keyItems: readonly string[];
  summary: string;
};

export function ExposureStage({ w, h, st }: { w: number; h: number; st: ExposureStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => stageSplit(w, h, ts, st.keyItems.length, st.keyItems, NEED_H * ts, keyTextW, 3), [w, h, ts, st.keyItems]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WalkAnchor id="sa.02.timeline" style={{ width: w, height: S.scene.h }}>
        <View accessible accessibilityRole="image" accessibilityLabel={st.summary} style={{ width: w, height: S.scene.h, overflow: 'hidden' }}>
          <PlannerScene w={w} h={S.scene.h} ts={ts} st={st} />
        </View>
      </WalkAnchor>
      <WalkAnchor id="sa.02.key" style={{ width: w, height: S.key.shown }}>
        <KeyStripA
          w={w}
          layout={S.layout}
          shown={S.key.shown}
          ts={ts}
          items={st.keyItems}
          swatch={(i, r) => <Swatch i={i} r={r} />}
          here={(i) => keyHere(KEY_SYMBOLS[i], st.plan)}
          letter={(i) => {
            const s = KEY_SYMBOLS[i];
            if (s === 'level') return { text: 'dBA', color: INK.print };
            if (s === 'duration') return { text: 'h', color: INK.print };
            if (s === 'share') return { text: '%', color: INK.print };
            if (s === 'unmeasured') return { text: '?', color: INK.unknown };
            return null;
          }}
          note="DIM LINES: NOT IN THE DRAWING NOW"
        />
      </WalkAnchor>
    </View>
  );
}

function PlannerScene({ w, h, ts, st }: { w: number; h: number; ts: number; st: ExposureStageState }) {
  const d = st.dose;
  const run = d.ok ? runningPct(d) : [];
  const maxPct = d.ok ? Math.max(d.totalPct, ...run, 0) : 0;
  const n = st.plan.segs.length;
  const L = useMemo(() => expLayout(w, h, ts, n, maxPct), [w, h, ts, n, maxPct]);
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        <ChartArt L={L} st={st} run={run} />
      </Canvas>
      <Words L={L} st={st} />
      <WalkAnchor id="sa.02.banner" style={[styles.spot, { left: L.banner.x, top: L.banner.y, width: L.banner.w, height: L.banner.h }]}>
        <View />
      </WalkAnchor>
      <WalkAnchor id="sa.02.meter" style={[styles.spot, { left: L.total.x, top: L.chart.y, width: L.total.w, height: L.rows.share + L.rowH - L.chart.y }]}>
        <View />
      </WalkAnchor>
    </View>
  );
}

/* ── the Skia layer ──────────────────────────────────────────────────────── */

function ChartArt({ L, st, run }: { L: ExpLayout; st: ExposureStageState; run: number[] }) {
  const k = L.ts;
  const d = st.dose;
  const y0 = yOf(L, 0);
  const y100 = yOf(L, 100);
  const { chart } = L;
  return (
    <Group>
      {/* the banner plate */}
      <RoundedRect x={L.banner.x} y={L.banner.y} width={L.banner.w} height={L.banner.h} r={3 * k} color="#15171c" />
      <RoundedRect x={L.banner.x} y={L.banner.y} width={L.banner.w} height={L.banner.h} r={3 * k} style="stroke" strokeWidth={0.8 * k} color="#4a4f5a" />
      <Line p1={vec(L.banner.x + 3 * k, L.banner.y + 0.9 * k)} p2={vec(L.banner.x + L.banner.w - 3 * k, L.banner.y + 0.9 * k)} color="rgba(255,255,255,0.1)" strokeWidth={0.6 * k} />
      {/* the meter face: bezel, scale rail and ticks, channel wells */}
      <MeterFace L={L} />
      {/* grid: the 0 % line, the top line, the 100 % line (dashed) */}
      <Line p1={vec(chart.x, chart.y)} p2={vec(chart.x + chart.w, chart.y)} color={INK.grid} strokeWidth={0.8 * k} />
      <Line p1={vec(chart.x, y0)} p2={vec(chart.x + chart.w, y0)} color="#6b6f78" strokeWidth={1 * k} />
      {/* the selected column's frame */}
      {st.plan.segs.map((s, i) => {
        if (s.id !== st.plan.selected) return null;
        const c = L.cols[i];
        return <RoundedRect key="sel" x={c.x - 1.5 * k} y={chart.y - 4 * k} width={c.w + 3 * k} height={L.rows.share + L.rowH - chart.y + 5 * k} r={4 * k} style="stroke" strokeWidth={1.4 * k} color={INK.sel} />;
      })}
      {/* each segment */}
      {d.ok
        ? d.segments.map((s, i) => {
            const c = L.cols[i];
            if (!c) return null;
            const before = i > 0 ? run[i - 1] : 0;
            const after = run[i];
            const bw = c.w * 0.62;
            const bx = c.x + (c.w - bw) / 2;
            const next = L.cols[i + 1]?.x ?? L.total.x;
            const runY = yOf(L, after);
            if (s.status === 'below_model') {
              const r = { x: bx, y: runY - 3.5 * k, w: bw, h: 7 * k };
              return (
                <Group key={i}>
                  <Rect x={r.x} y={r.y} width={r.w} height={r.h} color="#1b1d22" />
                  <Hatch r={r} k={k} color={INK.hatch} />
                  <Rect x={r.x} y={r.y} width={r.w} height={r.h} style="stroke" strokeWidth={0.8 * k} color="#8a8f99" />
                  <Line p1={vec(bx + bw, runY)} p2={vec(next + bw * 0.2, runY)} color="#80858f" strokeWidth={0.8 * k} />
                </Group>
              );
            }
            if (s.status === 'unmeasured') {
              const box = unknownBox(L, before);
              return (
                <Group key={i}>
                  <RoundedRect x={bx} y={box.top} width={bw} height={box.h} r={2 * k} style="stroke" strokeWidth={1.2 * k} color={INK.unknown}>
                    <DashPathEffect intervals={[3 * k, 2.5 * k]} />
                  </RoundedRect>
                  <Line p1={vec(bx + bw, runY)} p2={vec(next + bw * 0.2, runY)} color="#80858f" strokeWidth={0.8 * k} />
                </Group>
              );
            }
            const yTop = yOf(L, after);
            const yBot = yOf(L, before);
            const clipped = after > L.yMax;
            return (
              <Group key={i}>
                {yBot - yTop > 0.25 ? <MeterBar x={bx} y={yTop} w={bw} h={yBot - yTop} color={INK.bar} k={k} /> : <Line p1={vec(bx, yBot)} p2={vec(bx + bw, yBot)} color={INK.bar} strokeWidth={1.2 * k} />}
                {clipped ? <Path path={mk(zig(bx, chart.y + 2 * k, bw, k))} style="stroke" strokeWidth={1.4 * k} color={INK.glass} /> : null}
                <Line p1={vec(bx + bw, runY)} p2={vec(next + bw * 0.2, runY)} color="#80858f" strokeWidth={0.8 * k}>
                  <DashPathEffect intervals={[2 * k, 2 * k]} />
                </Line>
              </Group>
            );
          })
        : null}
      {/* the TOTAL column */}
      {d.ok ? <TotalBar L={L} total={d.totalPct} partial={d.partial} /> : null}
      {/* the 100 % line, over the bars */}
      <Line p1={vec(chart.x, y100)} p2={vec(chart.x + chart.w, y100)} color={INK.line100} strokeWidth={1.2 * k}>
        <DashPathEffect intervals={[5 * k, 3 * k]} />
      </Line>
    </Group>
  );
}

/* ── the meter face: bezel, scale and the channel wells ──────────────────── */

/** The minor tick step for a chart top (5 % up to 150 %, then 10 %, then 25 %). */
const minorStep = (yMax: number) => (yMax <= 150 ? 5 : yMax <= 200 ? 10 : 25);

/** A meter face behind the chart: a recessed bezel with a lit lower lip, a
 *  dark face with a soft glass reflection, the scale rail along the left
 *  with major ticks every 25 % and minor ticks between, a faint graticule at
 *  each major tick, the over-dose band above 100 % on the rail, and each
 *  column's recessed channel well. Numbers stay React Native Text (Words). */
function MeterFace({ L }: { L: ExpLayout }) {
  const k = L.ts;
  const { chart } = L;
  const y0 = yOf(L, 0);
  const y100 = yOf(L, 100);
  const face = { x: L.axis.x - 2 * k, y: chart.y - 5 * k, w: chart.x + chart.w - L.axis.x + 4 * k, h: y0 - chart.y + 8 * k };
  const d = useMemo(() => {
    let major = '';
    let minor = '';
    let grid = '';
    const st = minorStep(L.yMax);
    const n2 = (v: number) => v.toFixed(2);
    for (let v = 0; v <= L.yMax + 0.01; v += st) {
      const y = n2(yOf(L, v));
      if (v % 25 === 0) {
        major += `M${n2(chart.x - 5 * k)} ${y} L${n2(chart.x)} ${y} `;
        if (v > 0 && v !== 100) grid += `M${n2(chart.x)} ${y} L${n2(chart.x + chart.w)} ${y} `;
      } else minor += `M${n2(chart.x - 2.8 * k)} ${y} L${n2(chart.x)} ${y} `;
    }
    return { major: major.trim(), minor: minor.trim(), grid: grid.trim() };
  }, [L, chart.x, chart.w, k]);
  return (
    <Group>
      {/* bezel: dark top edge in shadow, lit lower lip */}
      <RoundedRect x={face.x - 1.5 * k} y={face.y - 1.5 * k} width={face.w + 3 * k} height={face.h + 3 * k} r={4 * k}>
        <LinearGradient start={vec(0, face.y - 1.5 * k)} end={vec(0, face.y + face.h + 1.5 * k)} colors={['#050506', '#1b1d22', '#2e3138']} />
      </RoundedRect>
      <RoundedRect x={face.x} y={face.y} width={face.w} height={face.h} r={3 * k}>
        <LinearGradient start={vec(0, face.y)} end={vec(0, face.y + face.h)} colors={['#0a0b0e', '#111318', '#0d0e12']} />
      </RoundedRect>
      {/* the channel wells */}
      {[...L.cols, L.total].map((c, i) => (
        <RoundedRect key={i} x={c.x + c.w * 0.16} y={chart.y} width={c.w * 0.68} height={y0 - chart.y} r={2 * k} color="rgba(255,255,255,0.025)" />
      ))}
      {/* the graticule, the scale rail and its ticks */}
      {d.grid ? <Path path={d.grid} style="stroke" strokeWidth={0.5 * k} color="rgba(160,170,190,0.09)" /> : null}
      <Line p1={vec(chart.x, chart.y)} p2={vec(chart.x, y0)} color="#4a4f5a" strokeWidth={0.8 * k} />
      <Rect x={chart.x - 1.6 * k} y={chart.y} width={1.6 * k} height={Math.max(0, y100 - chart.y)} color="rgba(255,107,94,0.55)" />
      <Path path={d.major} style="stroke" strokeWidth={0.9 * k} color="#a6a8b0" />
      {d.minor ? <Path path={d.minor} style="stroke" strokeWidth={0.5 * k} color="#6b6f78" /> : null}
      {/* the glass: a soft reflection across the upper left */}
      <RoundedRect x={face.x} y={face.y} width={face.w} height={face.h} r={3 * k}>
        <LinearGradient start={vec(face.x, face.y)} end={vec(face.x + face.w * 0.35, face.y + face.h)} colors={['rgba(255,255,255,0.045)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']} />
      </RoundedRect>
      <RoundedRect x={face.x} y={face.y} width={face.w} height={face.h} r={3 * k} style="stroke" strokeWidth={0.6 * k} color="rgba(0,0,0,0.9)" />
    </Group>
  );
}

/** A meter bar: a lit ladder of segments in the bar's color (lit left edge,
 *  shaded right edge, fine segment gaps, a bright cap at the top). */
function MeterBar({ x, y, w, h, color, k }: { x: number; y: number; w: number; h: number; color: string; k: number }) {
  const gaps = useMemo(() => {
    let s = '';
    for (let gy = y + h - 3 * k; gy > y + 0.5 * k; gy -= 3 * k) s += `M${x} ${gy} L${x + w} ${gy} `;
    return mk(s);
  }, [x, y, w, h, k]);
  return (
    <Group>
      <RoundedRect x={x - 1 * k} y={y - 1 * k} width={w + 2 * k} height={h + 2 * k} r={2 * k} color={color} opacity={0.18}>
        <BlurMask blur={2.5 * k} style="normal" />
      </RoundedRect>
      <RoundedRect x={x} y={y} width={w} height={h} r={1.5 * k} color={color} />
      <RoundedRect x={x} y={y} width={w} height={h} r={1.5 * k}>
        <LinearGradient start={vec(x, 0)} end={vec(x + w, 0)} colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.28)']} />
      </RoundedRect>
      <Path path={gaps} style="stroke" strokeWidth={0.7 * k} color="rgba(6,8,12,0.55)" />
      {h > 2 * k ? <Rect x={x + 0.6 * k} y={y + 0.4 * k} width={w - 1.2 * k} height={0.9 * k} color="rgba(255,255,255,0.55)" /> : null}
    </Group>
  );
}

/** A zigzag across a clipped bar's top: the bar goes on past the chart. */
function zig(x: number, y: number, w: number, k: number): string {
  const n = 4;
  let s = `M${x} ${y + 2 * k}`;
  for (let i = 1; i <= n; i++) s += ` L${x + (w * i) / n} ${y + (i % 2 ? -1 : 2) * k}`;
  return s;
}

function TotalBar({ L, total, partial }: { L: ExpLayout; total: number; partial: boolean }) {
  const k = L.ts;
  const c = L.total;
  const bw = c.w * 0.62;
  const bx = c.x + (c.w - bw) / 2;
  const y0 = yOf(L, 0);
  const yT = yOf(L, total);
  return (
    <Group>
      <RoundedRect x={c.x} y={L.chart.y - 4 * k} width={c.w} height={L.rows.share + L.rowH - L.chart.y + 5 * k} r={4 * k} style="stroke" strokeWidth={0.8 * k} color="#3a3e47" />
      {y0 - yT > 0.25 ? <MeterBar x={bx} y={yT} w={bw} h={y0 - yT} color={INK.total} k={k} /> : null}
      {total > L.yMax ? <Path path={mk(zig(bx, L.chart.y + 2 * k, bw, k))} style="stroke" strokeWidth={1.4 * k} color={INK.glass} /> : null}
      {partial ? (
        <RoundedRect x={bx} y={Math.max(L.chart.y, yT - 22 * k)} width={bw} height={yT - Math.max(L.chart.y, yT - 22 * k)} r={1.5 * k} style="stroke" strokeWidth={1.2 * k} color={INK.unknown}>
          <DashPathEffect intervals={[3 * k, 2.5 * k]} />
        </RoundedRect>
      ) : null}
    </Group>
  );
}

function Hatch({ r, k, color }: { r: KR; k: number; color: string }) {
  const d = useMemo(() => {
    let s = '';
    for (let x = r.x - r.h; x < r.x + r.w; x += 4 * k) {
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

/* ── the words ───────────────────────────────────────────────────────────── */

function Cell({ L, x, w, y, text, color = INK.print, mono = false, big = false }: { L: ExpLayout; x: number; w: number; y: number; text: string; color?: string; mono?: boolean; big?: boolean }) {
  const fs = big ? L.fs.big : L.fs.cell;
  return (
    <Text allowFontScaling={false} {...fitValue(fs)} style={[styles.cell, { left: x - 1, top: y, width: w + 2, height: L.rowH, fontSize: fs, lineHeight: L.rowH, color, fontFamily: mono ? fonts.mono : fonts.oswaldMedium }]}>
      {text}
    </Text>
  );
}

function Words({ L, st }: { L: ExpLayout; st: ExposureStageState }): ReactNode {
  const d = st.dose;
  const axisLabel = (pct: number) => (
    <Text allowFontScaling={false} key={pct} {...fitValue(L.fs.axis)} style={[styles.axis, { left: L.axis.x, top: yOf(L, pct) - L.fs.axis * 0.75, width: L.axis.w, fontSize: L.fs.axis, lineHeight: L.fs.axis * 1.5 }]}>
      {`${pct}%`}
    </Text>
  );
  return (
    <>
      <View style={[styles.spot, styles.center, { left: L.banner.x + 4 * L.ts, top: L.banner.y, width: L.banner.w - 8 * L.ts, height: L.banner.h }]}>
        <Text allowFontScaling={false} numberOfLines={L.bannerLines} style={{ color: INK.print, fontFamily: fonts.barlowMedium, fontSize: L.fs.banner, lineHeight: L.fs.banner * 1.3, textAlign: 'center' }}>
          {BANNER_TEXT}
        </Text>
      </View>
      {/* The top label only when it clears the 100% label (a short chart puts them ~7 pt apart). */}
      {[0, 100, ...(yOf(L, 100) - yOf(L, L.yMax) >= L.fs.axis * 1.2 ? [L.yMax] : [])].map(axisLabel)}

      {st.plan.segs.map((s, i) => {
        const c = L.cols[i];
        if (!c) return null;
        const r = d.ok ? d.segments[i] : null;
        const name = c.w >= s.label.length * L.fs.cell * 0.5 ? s.label : s.short;
        // A narrow column (many segments on a small phone) gets a shorter form of the same words, never a cut one.
        const level = s.kind === 'break' ? fitForm(levelForms(`< ${MODEL_MIN_DBA} dBA`), c.w) : !s.measured ? '? dBA' : fmtDba(s.dBA);
        const qm = r?.status === 'unmeasured' ? unknownBox(L, i > 0 && d.ok ? runningPct(d)[i - 1] : 0) : null;
        const share = !r ? '' : r.status === 'unmeasured' ? '?' : r.status === 'below_model' ? '—' : fmtPct(r.pct);
        const sel = s.id === st.plan.selected;
        return (
          <View key={s.id} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Cell L={L} x={c.x} w={c.w} y={L.rows.name} text={name} color={sel ? INK.sel : INK.print} />
            <Cell L={L} x={c.x} w={c.w} y={L.rows.level} text={level} color={!s.measured ? INK.unknown : INK.dim} mono />
            <Cell L={L} x={c.x} w={c.w} y={L.rows.time} text={fitForm(timeForms(fmtTime(s.hours)), c.w)} color={INK.dim} mono />
            <Cell L={L} x={c.x} w={c.w} y={L.rows.share} text={share} color={r?.status === 'unmeasured' ? INK.unknown : INK.print} mono />
            {qm ? (
              <Text allowFontScaling={false} style={[styles.qmark, { left: c.x, width: c.w, top: qm.markTop, height: qm.markH, lineHeight: qm.markH, fontSize: 13 * L.ts }]}>?</Text>
            ) : null}
          </View>
        );
      })}

      <Cell L={L} x={L.total.x} w={L.total.w} y={L.rows.name} text="TOTAL" color={INK.total} />
      <Cell L={L} x={L.total.x} w={L.total.w} y={L.rows.level} text={d.ok && d.partial ? 'PARTIAL' : ''} color={INK.unknown} />
      <Cell L={L} x={L.total.x} w={L.total.w} y={L.rows.time} text={d.ok ? fitForm(timeForms(fmtTime(d.totalHours)), L.total.w) : ''} color={INK.dim} mono />
      <Cell L={L} x={L.total.x} w={L.total.w} y={L.rows.share} text={d.ok ? fmtPct(d.totalPct) : '—'} color={INK.total} mono big />

      {!d.ok ? (
        <View style={[styles.spot, styles.center, { left: L.chart.x, top: L.chart.y, width: L.chart.w, height: L.chart.h }]}>
          <Text allowFontScaling={false} numberOfLines={3} style={[styles.msg, { fontSize: 10 * L.ts, lineHeight: 13 * L.ts }]}>{`NO TOTAL · ${d.message}`}</Text>
        </View>
      ) : st.plan.segs.length === 0 ? (
        <View style={[styles.spot, styles.center, { left: L.chart.x, top: L.chart.y, width: L.total.x - L.chart.x, height: L.chart.h }]}>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.msg, { fontSize: 10 * L.ts, lineHeight: 13 * L.ts }]}>No segments yet. Tap SEGMENTS to add one.</Text>
        </View>
      ) : null}
    </>
  );
}

/* ── the KEY's symbols (design 24 × 12) ──────────────────────────────────── */

function Swatch({ i, r }: { i: number; r: KR }): ReactNode {
  const k = r.h / 12;
  const t = [{ translateX: r.x }, { translateY: r.y }, { scale: k }];
  switch (KEY_SYMBOLS[i]) {
    case 'bar':
      return (
        <Group transform={t}>
          <RoundedRect x={7} y={1} width={10} height={10} r={1} color={INK.bar} />
        </Group>
      );
    case 'total':
      return (
        <Group transform={t}>
          <RoundedRect x={7} y={0.5} width={10} height={11} r={1} color={INK.total} />
        </Group>
      );
    case 'line100':
      return (
        <Group transform={t}>
          {/* the scale rail is red above the 100% line: the same red strip as on the drawing */}
          <Rect x={1} y={0.5} width={2} height={5.5} color="rgba(255,107,94,0.55)" />
          <Line p1={vec(1, 6)} p2={vec(23, 6)} color={INK.line100} strokeWidth={1.2}>
            <DashPathEffect intervals={[4, 2.5]} />
          </Line>
        </Group>
      );
    case 'break':
      return (
        <Group transform={t}>
          <Rect x={3} y={3} width={18} height={6} color="#1b1d22" />
          <Hatch r={{ x: 3, y: 3, w: 18, h: 6 }} k={0.8} color={INK.hatch} />
          <Rect x={3} y={3} width={18} height={6} style="stroke" strokeWidth={0.7} color="#8a8f99" />
        </Group>
      );
    case 'unmeasured':
      return (
        <Group transform={t}>
          <RoundedRect x={5} y={0.5} width={14} height={11} r={1} style="stroke" strokeWidth={1} color={INK.unknown}>
            <DashPathEffect intervals={[2, 1.6]} />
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
      return null; // level, duration, share: the letters are the symbol
  }
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cell: { position: 'absolute', textAlign: 'center' },
  axis: { position: 'absolute', textAlign: 'right', color: '#c3c6cd', fontFamily: fonts.mono },
  qmark: { position: 'absolute', textAlign: 'center', color: colors.amber, fontFamily: fonts.oswaldSemiBold },
  msg: { color: colors.orange, fontFamily: fonts.barlowSemiBold, textAlign: 'center', paddingHorizontal: 6 },
});
