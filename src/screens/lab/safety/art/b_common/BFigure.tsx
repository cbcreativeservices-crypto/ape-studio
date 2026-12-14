/**
 * Pro Audio Safety Lab, group B drawings: the shared frame and a few Skia
 * parts. The frame is the Grounding lab's FigureCanvas (the drawing scaled to
 * the column, its words as Text over it at 9 pt or more, its KEY inside the
 * same frame), plus:
 *   • spots: touch areas that open a card (each its own labeled button, a
 *     sibling of the drawing image, never inside another accessible element);
 *   • marks: named parts of the drawing a walk can light (a tag, a zone, a
 *     panel). They take no touches.
 * Static drawings: nothing moves, blinks or plays a sound.
 */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { Shadow, StopSign, lighten } from '../../../grounding/art/sharedB/finish';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { octagon } from '../../../grounding/art/faultTree/geometry';
import { INK, type FigLabel, type KeySwatch } from '../../../grounding/art/figureKey/types';
import { spotAnchor, type SaAnchor } from '../../pages/bWalk';

export type Rect = { x: number; y: number; w: number; h: number };
export type FigSpot = Rect & { cardId: string; name: string };
export type FigMark = Rect & { id: SaAnchor };

export function BFigure({
  num,
  box,
  figureAnchor,
  keyAnchor,
  keyItems,
  swatches,
  a11yLabel,
  draw,
  labels,
  spots = [],
  marks = [],
  openId,
  onOpen,
}: {
  num: number;
  box: { w: number; h: number };
  figureAnchor: SaAnchor;
  keyAnchor: SaAnchor;
  keyItems: readonly string[];
  swatches: readonly KeySwatch[];
  a11yLabel: string;
  draw: () => ReactNode;
  labels: readonly FigLabel[];
  spots?: readonly FigSpot[];
  marks?: readonly FigMark[];
  openId?: string;
  onOpen?: (cardId: string) => void;
}) {
  return (
    <FigureCanvas
      box={box}
      figureAnchor={figureAnchor}
      keyAnchor={keyAnchor}
      keyItems={keyItems}
      swatches={swatches}
      a11yLabel={a11yLabel}
      draw={draw}
      overlay={(k) => (
        <>
          <FigWords>
            <FigLabels labels={labels} k={k} />
          </FigWords>
          {marks.map((m) => (
            <WalkAnchor key={m.id} id={m.id} style={{ position: 'absolute', left: m.x * k, top: m.y * k, width: m.w * k, height: m.h * k, pointerEvents: 'none' }}>
              <View />
            </WalkAnchor>
          ))}
          {onOpen
            ? spots.map((s) => {
                const open = s.cardId === openId;
                return (
                  <WalkAnchor key={s.cardId} id={spotAnchor(num, s.cardId)} style={{ position: 'absolute', left: s.x * k, top: s.y * k, width: Math.max(44, s.w * k), height: Math.max(44, s.h * k) }}>
                    <Pressable
                      onPress={() => onOpen(s.cardId)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: open }}
                      accessibilityLabel={`${s.name}: open its card`}
                      style={{ flex: 1, borderRadius: 8, borderWidth: open ? 2 : 0, borderColor: INK.title }}
                    />
                  </WalkAnchor>
                );
              })
            : null}
        </>
      )}
    />
  );
}

/* ── Skia parts (design units) ───────────────────────────────────────────── */
/* Art pass 2026-12-02 (the Kick Drum standard, charter §12, and the Grounding
 * finish kit): a filled panel is a plate with a soft contact shadow, a top
 * sheen and a lit hairline; a badge is a shaded disc; the stop mark is the
 * kit's lit octagon. Outline-only panels (fill 'none') stay plain strokes. */

export function Panel({ x, y, w, h, r = 7, fill = INK.panel, stroke = INK.panelEdge, sw = 1, dash }: Rect & { r?: number; fill?: string; stroke?: string; sw?: number; dash?: boolean }) {
  const solid = fill !== 'none';
  const hex = /^#[0-9a-f]{6}$/i.test(fill);
  return (
    <Group>
      {solid ? <Shadow x={x} y={y} w={w} h={h} r={r} blur={Math.max(1.2, Math.min(4, Math.min(w, h) * 0.1))} dx={0.6} dy={Math.min(1.8, h * 0.08)} opacity={0.55} /> : null}
      {solid ? (
        <RoundedRect x={x} y={y} width={w} height={h} r={r} color={hex ? undefined : fill}>
          {hex ? <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[lighten(fill, 12), fill, fill]} /> : null}
        </RoundedRect>
      ) : null}
      {solid && h > 10 ? <Line p1={vec(x + r, y + sw + 0.5)} p2={vec(x + w - r, y + sw + 0.5)} color="rgba(255,255,255,0.08)" strokeWidth={0.6} /> : null}
      <RoundedRect x={x + sw / 2} y={y + sw / 2} width={w - sw} height={h - sw} r={r} style="stroke" strokeWidth={sw} color={stroke}>
        {dash ? <DashPathEffect intervals={[4, 3]} /> : null}
      </RoundedRect>
    </Group>
  );
}

/** The stop-work symbol: the kit's lit red octagon with a white rim and bar. */
export function StopMark({ cx, cy, r = 9 }: { cx: number; cy: number; r?: number }) {
  return <StopSign d={octagon(cx, cy, r)} cx={cx} cy={cy} r={r} />;
}

/** A round badge (a map marker, a numbered item): a shaded disc lit from the
 *  upper left, a soft shadow and a colored rim. */
export function Badge({ cx, cy, r = 9, fill = '#14161b', stroke = INK.title }: { cx: number; cy: number; r?: number; fill?: string; stroke?: string }) {
  const hex = /^#[0-9a-f]{6}$/i.test(fill);
  return (
    <Group>
      <Circle cx={cx + r * 0.08} cy={cy + r * 0.16} r={r + 0.3} color="rgba(0,0,0,0.55)">
        <BlurMask blur={Math.max(0.8, r * 0.14)} style="normal" />
      </Circle>
      <Circle cx={cx} cy={cy} r={r} color={hex ? undefined : fill}>
        {hex ? <RadialGradient c={vec(cx - r * 0.35, cy - r * 0.4)} r={r * 1.5} colors={[lighten(fill, 22), fill, '#050506']} /> : null}
      </Circle>
      <Circle cx={cx} cy={cy} r={r - 0.7} style="stroke" strokeWidth={1.4} color={stroke} />
      <Circle cx={cx} cy={cy} r={r - 1.7} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.6)" />
    </Group>
  );
}

/** A stroked path (design units). */
export function Stroke({ d, color, w = 1.6, dash }: { d: string; color: string; w?: number; dash?: readonly number[] }) {
  return (
    <Path path={d} style="stroke" strokeWidth={w} color={color} strokeCap="round" strokeJoin="round">
      {dash ? <DashPathEffect intervals={[...dash]} /> : null}
    </Path>
  );
}

/** A filled path. */
export function Fill({ d, color }: { d: string; color: string }) {
  return <Path path={d} color={color} />;
}
