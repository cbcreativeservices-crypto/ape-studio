/**
 * Electronics Workbench lab: THE SCHEMATIC PANEL. Draws one Sheet in exactly w × h px on a transparent ground.
 *
 *   Everything placed comes from geometry.ts layoutSheet (pure, tested: no word covers a part, a wire, a dot, an
 *   arrow, a probe or another word, every word ≥ 9 pt). One Canvas, painted in this order:
 *     1. frames (dashed boxes round a stage), 2. wires (a dark rim under each stroke, so a crossing reads as a
 *     crossing; 'live' brighter with a soft glow, 'dim' faint, 'missing' dashed amber, 'broken' with a gap and
 *     two red end ticks), 3. junction dots, 4. parts (symbols.tsx), with their fault ✕ badges and heat marks,
 *     5. current chevrons, 6. probes.
 *   Then the words, as RN Text over the canvas (Lbl), each colored by its role and always readable on its own.
 *
 *   Not accessible itself: the bench that hosts it gives the picture its words (sheetSummary). Static: no
 *   animation, no timers.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, Path, vec } from '@shopify/react-native-skia';
import { Chevron, INK, Lbl } from '../../../grounding/art/sharedB/parts';
import { BADGE, TEXT_SLACK, layoutSheet, type LabelBox, type SheetLayout, type WireLayout } from './geometry';
import type { Sheet } from './sheet';
import { FaultBadge, HeatMark, LEAD_WORD_INK, PartAt, ProbeGlyph, SCH, pathOf } from './symbols';

/** How far (px) a Lbl's anchor sits below its line's visual center: Lbl puts the line's top at y − 0.72 × size
 *  and its line is 1.35 × size tall, so the center is at y − 0.045 × size. */
const LBL_CENTER = 0.045;

const ROLE_INK: Record<LabelBox['role'], string> = {
  name: INK.print,
  value: INK.dim,
  inner: INK.print,
  tag_volts: SCH.volts,
  tag_amps: SCH.current,
  tag_name: INK.dim,
  tag_note: INK.print,
  probe: INK.print,
  frame: INK.dim,
  arrow: SCH.current,
};

const polyD = (pts: readonly { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

function wireInk(wl: WireLayout): string {
  switch (wl.look) {
    case 'live':
      return SCH.wireLive;
    case 'dim':
      return SCH.wireDim;
    case 'missing':
      return SCH.missing;
    default:
      return SCH.wire;
  }
}

function Wires({ L }: { L: SheetLayout }) {
  const { wire: ww, rim } = L.stroke;
  // A broken wire is drawn as two pieces either side of its gap.
  const pieces = L.wires.map((wl) => {
    if (!wl.gap) return { wl, ds: [polyD(wl.pts)] };
    const { a, b } = wl.gap;
    const ds: string[] = [];
    let cur: { x: number; y: number }[] = [wl.pts[0]!];
    let cut = false;
    for (let i = 1; i < wl.pts.length; i++) {
      const p0 = wl.pts[i - 1]!;
      const p1 = wl.pts[i]!;
      const onIt = (q: { x: number; y: number }) => Math.abs((p1.x - p0.x) * (q.y - p0.y) - (p1.y - p0.y) * (q.x - p0.x)) < 0.01 && Math.min(p0.x, p1.x) - 0.01 <= q.x && q.x <= Math.max(p0.x, p1.x) + 0.01 && Math.min(p0.y, p1.y) - 0.01 <= q.y && q.y <= Math.max(p0.y, p1.y) + 0.01;
      if (!cut && onIt(a) && onIt(b)) {
        const da = Math.hypot(a.x - p0.x, a.y - p0.y);
        const db = Math.hypot(b.x - p0.x, b.y - p0.y);
        const [n, f] = da <= db ? [a, b] : [b, a];
        cur.push(n);
        ds.push(polyD(cur));
        cur = [f];
        cut = true;
      }
      cur.push(p1);
    }
    ds.push(polyD(cur));
    return { wl, ds };
  });
  return (
    <Group>
      {/* rims first, so every stroke sits on a dark border and a crossing reads as two wires */}
      {pieces.map(({ wl, ds }) =>
        ds.map((d, i) => <Path key={`r${wl.id}${i}`} path={pathOf(d)} style="stroke" strokeWidth={ww + 2 * rim} strokeJoin="round" strokeCap="butt" color={SCH.glass} />),
      )}
      {pieces.map(({ wl, ds }) =>
        ds.map((d, i) =>
          wl.look === 'live' ? <Path key={`g${wl.id}${i}`} path={pathOf(d)} style="stroke" strokeWidth={ww * 2.6} strokeJoin="round" strokeCap="round" color={SCH.wireGlow} /> : null,
        ),
      )}
      {pieces.map(({ wl, ds }) =>
        ds.map((d, i) =>
          wl.look === 'missing' ? (
            <Path key={`w${wl.id}${i}`} path={pathOf(d)} style="stroke" strokeWidth={ww} strokeJoin="round" strokeCap="butt" color={SCH.missing}>
              <DashPathEffect intervals={[ww * 2.6, ww * 2]} />
            </Path>
          ) : (
            <Path key={`w${wl.id}${i}`} path={pathOf(d)} style="stroke" strokeWidth={wl.look === 'live' ? ww * 1.1 : ww} strokeJoin="round" strokeCap="round" color={wireInk(wl)} />
          ),
        ),
      )}
      {pieces.map(({ wl }) => {
        if (!wl.gap) return null;
        // two short red ticks across the wire at the gap's ends
        const { a, b } = wl.gap;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = -(b.y - a.y) / len;
        const ny = (b.x - a.x) / len;
        const t = ww * 2.2;
        return (
          <Group key={`k${wl.id}`}>
            <Line p1={vec(a.x - nx * t, a.y - ny * t)} p2={vec(a.x + nx * t, a.y + ny * t)} color={SCH.broken} strokeWidth={ww * 0.85} strokeCap="round" />
            <Line p1={vec(b.x - nx * t, b.y - ny * t)} p2={vec(b.x + nx * t, b.y + ny * t)} color={SCH.broken} strokeWidth={ww * 0.85} strokeCap="round" />
          </Group>
        );
      })}
    </Group>
  );
}

export function SchematicPanel({ w, h, ts, sheet }: { w: number; h: number; ts: number; sheet: Sheet }) {
  const L = useMemo(() => layoutSheet(sheet, w, h, ts), [sheet, w, h, ts]);
  const used = useMemo(() => new Map(L.parts.map((p) => [p.id, new Set(p.used)])), [L]);
  const s = L.fit.s;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {L.frames.map((fr, i) => {
          // the dashed edge stops round the frame's own title, so the title is never struck through
          const t = L.labels.find((l) => l.owner === `frame:${i}`);
          const edge = (
            <Path path={pathOf(`M${fr.rect.x} ${fr.rect.y} h${fr.rect.w} v${fr.rect.h} h${-fr.rect.w} Z`)} style="stroke" strokeWidth={L.stroke.thin * 0.9} color={SCH.frame}>
              <DashPathEffect intervals={[4 * ts, 3 * ts]} />
            </Path>
          );
          return t ? (
            <Group key={`fr${i}`} clip={pathOf(`M${t.x - 2 * ts} ${t.y - ts} h${t.w + 4 * ts} v${t.h + 2 * ts} h${-(t.w + 4 * ts)} Z`)} invertClip>
              {edge}
            </Group>
          ) : (
            <Group key={`fr${i}`}>{edge}</Group>
          );
        })}
        <Wires L={L} />
        {L.dots.map((d, i) => (
          <Group key={`d${i}`}>
            <Circle cx={d.x} cy={d.y} r={L.dotR + L.stroke.rim * 0.6} color={SCH.glass} />
            <Circle cx={d.x} cy={d.y} r={L.dotR} color={SCH.dot} />
          </Group>
        ))}
        {L.parts.map((p) => (
          <PartAt key={p.id} part={p.part} x={p.x} y={p.y} s={s} swPx={L.stroke.body} used={used.get(p.id)} />
        ))}
        {L.parts.map((p) =>
          p.badge ? (
            p.badge.kind === 'fault' ? (
              <FaultBadge key={`b${p.id}`} x={p.badge.x} y={p.badge.y} r={BADGE.r * ts} />
            ) : (
              <HeatMark key={`b${p.id}`} x={p.badge.x} y={p.badge.y} w={BADGE.heatW * ts} h={BADGE.heatH * ts} sw={L.stroke.thin} />
            )
          ) : null,
        )}
        {L.chevrons.map((c, i) => (
          <Chevron key={`c${i}`} x={c.x} y={c.y} a={c.a} k={c.k} color={SCH.current} />
        ))}
        {L.probes.map((p, i) => (
          <ProbeGlyph key={`p${i}`} p={p} ts={ts} />
        ))}
      </Canvas>
      {L.labels.map((l) => (
        <Lbl
          key={l.id}
          x={l.cx}
          y={l.cy + LBL_CENTER * l.fs}
          fs={l.fs}
          width={l.w + TEXT_SLACK * ts}
          color={l.role === 'probe' && l.lead ? LEAD_WORD_INK[l.lead] : ROLE_INK[l.role]}
        >
          {l.text}
        </Lbl>
      ))}
    </View>
  );
}

export default SchematicPanel;
