/**
 * Electronics Workbench lab — the OSCILLOSCOPE SCREEN panel (Lessons 6, 7 and
 * every lesson that shows a waveform). A real 10 × 8 division graticule
 * (ScopeGlass, DIVS_X × DIVS_Y from engine/scope.ts) with a time base:
 *
 *   • up to three traces, each its own color AND its own end tag (its name and
 *     volts per division right of the screen, or "CH1" there and the full
 *     words under the screen when the panel is short of width), and a 0 V
 *     flag carrying its channel number at the left edge;
 *   • a trace that runs past the top or bottom is drawn flat along that edge
 *     (as a scope does) and the words OFF SCREEN appear at that edge;
 *   • the trigger flag (T) at the right edge, and NOT TRIGGERED above the
 *     screen when the engine says the trigger is not armed;
 *   • the caption row: the time base ("1 ms/div"), the caption, the note.
 *
 * The engine decides every number (engine/signal.ts renderWave makes the
 * samples, engine/scope.ts decides the trigger); this panel only draws.
 * Static: no sweep, no timers. Layout: geometry.ts scopeLayout / traceD.
 *
 *   panels: [{ id: 'scope', minH: minHeight('scope'), render: (w, h, ts) => (
 *     <ScopePanel w={w} h={h} ts={ts} timePerDiv={0.001}
 *       traces={[{ id: 'in', label: 'CH1 INPUT', samples, voltsPerDiv: 0.5, zeroDiv: 0, ink: 'a' }]}
 *       trigger={{ levelDiv: 0, armed: true }} caption="1 kHz SINE" />) }]
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, DashPathEffect, Group, Line, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, mk } from '../../../grounding/art/sharedB/parts';
import { ScopeGlass } from '../../../grounding/art/sharedB/finish';
import { DIVS_X, DIVS_Y } from '../../engine/scope';
import { SCOPE, STROKE, scopeLayout, timePerDivText, traceD, traceExtent, voltsPerDivText, type Ink, type LabelBox, type ScopeFlag, type ScopeLayout } from './geometry';
import { PANEL_INK, PanelWords, dashAt, inkOf } from './swatches';

export type ScopeTrace = {
  id: string;
  /** "CH1 INPUT" (the channel number is read from "CH1"; otherwise the trace's place, 1 to 3) */
  label: string;
  /** volts, evenly spaced over the screen's 10 divisions (renderWave's spacing; scopeTrace gives this) */
  samples: ArrayLike<number>;
  voltsPerDiv: number;
  /** where 0 V sits, in divisions above the screen's center */
  zeroDiv: number;
  ink: Ink;
  dashed?: boolean;
};

export type ScopePanelProps = {
  w: number;
  h: number;
  ts: number;
  /** 1 to 3 traces */
  traces: readonly ScopeTrace[];
  /** seconds per division */
  timePerDiv: number;
  /** The time base in the words the lesson's own dial uses ("0.2 ms/div"), when they differ from fmtSeconds'
   *  ("200 µs/div"): the number under the screen is then the one on the key and on the guide card (walker
   *  WK3-A-6-04, 2026-12-15). Left out: timePerDivText(timePerDiv). */
  timeBaseText?: string;
  caption?: string;
  /** the trigger level in divisions above the center, and whether the engine found it inside the wave */
  trigger?: { levelDiv: number; armed: boolean };
  note?: string;
};

const WORD_INK: Readonly<Record<string, string>> = {
  offscreen: INK.red,
  untriggered: INK.amber,
  timebase: INK.print,
  caption: INK.dim,
  note: INK.amber,
  zeroDigit: PANEL_INK.onFlag,
  trigDigit: PANEL_INK.onFlag,
};

function wordColor(l: LabelBox): string {
  if (l.ink && (l.role === 'tagLabel' || l.role === 'tagScale' || l.role === 'chanRow')) return inkOf(l.ink);
  return WORD_INK[l.role] ?? INK.print;
}

/** A flag: a body with a point (its point marks the level at the screen's edge). */
function flagD(f: ScopeFlag, point: number): string {
  const { r, tip } = f;
  if (f.dir === 'right') {
    const b = r.x + r.w - point;
    return `M${r.x} ${r.y} L${b} ${r.y} L${tip.x} ${tip.y} L${b} ${r.y + r.h} L${r.x} ${r.y + r.h} Z`;
  }
  const b = r.x + point;
  return `M${tip.x} ${tip.y} L${b} ${r.y} L${r.x + r.w} ${r.y} L${r.x + r.w} ${r.y + r.h} L${b} ${r.y + r.h} Z`;
}

export function ScopePanel({ w, h, ts, traces, timePerDiv, timeBaseText, caption, trigger, note }: ScopePanelProps) {
  const shown = useMemo(() => traces.slice(0, 3), [traces]);
  const L = useMemo<ScopeLayout>(() => {
    const specs = shown.map((t) => {
      const e = traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
      return { label: t.label, scale: voltsPerDivText(t.voltsPerDiv), zeroDiv: t.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: t.ink };
    });
    return scopeLayout(w, h, ts, { traces: specs, timeBase: timeBaseText ?? timePerDivText(timePerDiv), caption, note, trigger: trigger ?? null });
  }, [w, h, ts, shown, timePerDiv, timeBaseText, caption, note, trigger]);
  const paths = useMemo(() => shown.map((t) => mk(traceD(t.samples, t.voltsPerDiv, t.zeroDiv, L).d)), [shown, L]);
  const dash = dashAt(ts);
  const point = SCOPE.MARK_POINT * ts;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={{ width: w, height: h }}>
        <ScopeGlass x={L.grat.x} y={L.grat.y} w={L.grat.w} h={L.grat.h} r={STROKE.corner * ts} divX={DIVS_X} divY={DIVS_Y} bezel={L.bezel} />

        {/* the traces: a soft phosphor glow under a crisp line */}
        {shown.map((t, i) => (
          <Group key={t.id}>
            <Path path={paths[i]} style="stroke" strokeWidth={STROKE.traceGlow * ts} strokeJoin="round" color={inkOf(t.ink)} opacity={0.2}>
              <BlurMask blur={STROKE.glowBlur * ts} style="normal" />
            </Path>
            <Path path={paths[i]} style="stroke" strokeWidth={STROKE.trace * ts} strokeJoin="round" strokeCap="round" color={inkOf(t.ink)}>
              {t.dashed ? <DashPathEffect intervals={dash} /> : null}
            </Path>
          </Group>
        ))}

        {/* 0 V flags at the left edge (the channel number on each) */}
        {L.traces.map((tr, i) => (
          <Group key={`z${i}`}>
            <Path path={mk(flagD(tr.zero, point))} color={inkOf(tr.ink)} />
            <Path path={mk(flagD(tr.zero, point))} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.6)" />
          </Group>
        ))}

        {/* the trigger flag at the right edge */}
        {L.trig ? (
          <Group>
            <Path path={mk(flagD(L.trig, point))} color={PANEL_INK.trigger} />
            <Path path={mk(flagD(L.trig, point))} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.6)" />
          </Group>
        ) : null}

        {/* end tags: a leader from the trace's end at the screen's edge, the tag, its line-style sample */}
        {L.traces.map((tr, i) => {
          const t = shown[i];
          const ink = inkOf(tr.ink);
          const r = tr.tag.r;
          return (
            <Group key={`t${i}`}>
              <Line p1={vec(tr.tag.from.x, tr.tag.from.y)} p2={vec(tr.tag.to.x, tr.tag.to.y)} color={ink} strokeWidth={STROKE.leader * ts} />
              <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={STROKE.corner * ts} color="#101216" />
              <RoundedRect x={r.x + 0.4} y={r.y + 0.4} width={r.w - 0.8} height={r.h - 0.8} r={STROKE.corner * ts} style="stroke" strokeWidth={0.8} color={ink} opacity={0.7} />
              {tr.tag.swatch ? (
                <Line p1={vec(tr.tag.swatch.x0, tr.tag.swatch.y)} p2={vec(tr.tag.swatch.x1, tr.tag.swatch.y)} color={ink} strokeWidth={STROKE.swatch * ts} strokeCap="butt">
                  {t?.dashed ? <DashPathEffect intervals={dash} /> : null}
                </Line>
              ) : null}
              {tr.rowSwatch ? (
                <Line p1={vec(tr.rowSwatch.x0, tr.rowSwatch.y)} p2={vec(tr.rowSwatch.x1, tr.rowSwatch.y)} color={ink} strokeWidth={STROKE.swatch * ts} strokeCap="butt">
                  {t?.dashed ? <DashPathEffect intervals={dash} /> : null}
                </Line>
              ) : null}
            </Group>
          );
        })}
      </Canvas>
      <PanelWords labels={L.labels} color={wordColor} />
    </View>
  );
}
